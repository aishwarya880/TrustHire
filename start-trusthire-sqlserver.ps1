$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$ApiDir = Join-Path $ProjectRoot "TrustHire.API"
$Cloudflared = Join-Path $env:LOCALAPPDATA "cloudflared\cloudflared.exe"

if (-not (Test-Path $Cloudflared)) {
  Write-Host "cloudflared.exe not found at $Cloudflared"
  exit 1
}

Write-Host "1. Ensuring TrustHire.API (SQL Server -> TrustHireDB) is running on http://localhost:5204 ..."
$listening = Get-NetTCPConnection -LocalPort 5204 -State Listen -ErrorAction SilentlyContinue
if (-not $listening) {
  Start-Process -FilePath "dotnet" -ArgumentList "run --launch-profile http" -WorkingDirectory $ApiDir -WindowStyle Minimized
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    try {
      $null = Invoke-RestMethod "http://localhost:5204/api/health" -TimeoutSec 2
      break
    } catch {}
  }
}

Write-Host "2. Starting Cloudflare HTTPS tunnel ..."
$logFile = Join-Path $env:TEMP "trusthire-cloudflared.log"
Remove-Item $logFile -Force -ErrorAction SilentlyContinue
$tunnelProc = Start-Process -FilePath $Cloudflared -ArgumentList "tunnel --url http://localhost:5204 --http-host-header localhost --logfile `"$logFile`"" -PassThru -WindowStyle Minimized

$tunnelUrl = ""
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Seconds 1
  if (Test-Path $logFile) {
    $match = Select-String -Path $logFile -Pattern "https://[a-z0-9-]+\.trycloudflare\.com" | Select-Object -First 1
    if ($match) {
      $tunnelUrl = $match.Matches[0].Value
      break
    }
  }
}

if (-not $tunnelUrl) {
  Write-Host "Could not detect trycloudflare URL. Check $logFile"
  exit 1
}

Write-Host "3. Tunnel live at: $tunnelUrl"
Write-Host "4. Updating Vercel TRUSTHIRE_API_URL_PRODUCTION and deploying ..."
Push-Location $ProjectRoot
try {
  npx.cmd --yes vercel env rm TRUSTHIRE_API_URL_PRODUCTION production --yes 2>$null | Out-Null
  $tunnelUrl | npx.cmd --yes vercel env add TRUSTHIRE_API_URL_PRODUCTION production
  npx.cmd --yes vercel deploy --prod --yes
} finally {
  Pop-Location
}
Write-Host "Done! Keep this PowerShell / background processes open while Vercel uses your local SSMS TrustHireDB."
