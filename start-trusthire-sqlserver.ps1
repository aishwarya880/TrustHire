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
  Start-Process -FilePath "dotnet" -ArgumentList "run --launch-profile http --no-build" -WorkingDirectory $ApiDir -WindowStyle Minimized
  $apiReady = $false
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    try {
      $null = Invoke-RestMethod "http://localhost:5204/api/health" -TimeoutSec 2
      $apiReady = $true
      break
    } catch {}
  }
  if (-not $apiReady) {
    Write-Host "TrustHire.API failed to respond on http://localhost:5204/api/health"
    exit 1
  }
}

Write-Host "2. Restarting Cloudflare HTTPS tunnel (HTTP/2) ..."
Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
$logFile = Join-Path $env:TEMP "trusthire-cloudflared.log"
Remove-Item $logFile -Force -ErrorAction SilentlyContinue
$tunnelProc = Start-Process -FilePath $Cloudflared -ArgumentList "tunnel --url http://localhost:5204 --http-host-header localhost --protocol http2 --logfile `"$logFile`"" -PassThru -WindowStyle Minimized

$tunnelUrl = ""
for ($i = 0; $i -lt 35; $i++) {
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

Write-Host "3. Waiting for tunnel DNS & health at $tunnelUrl ..."
$tunnelHost = ([uri]$tunnelUrl).Host
$tunnelIp = ""
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Seconds 1
  $rec = Resolve-DnsName $tunnelHost -Server 8.8.8.8 -Type A -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($rec.IPAddress) {
    $tunnelIp = $rec.IPAddress
    $probe = curl.exe -sS --resolve "${tunnelHost}:443:${tunnelIp}" -o NUL -w "%{http_code}" "$tunnelUrl/api/health" 2>$null
    if ($probe -eq "200") { break }
  }
}
Write-Host "   Tunnel live at: $tunnelUrl (IP: $tunnelIp)"
Write-Host "4. Deploying Vercel frontend with tunnel URL ($tunnelUrl) ..."
Push-Location $ProjectRoot
try {
  npx.cmd --yes vercel deploy --prod --build-env "TRUSTHIRE_API_URL_PRODUCTION=$tunnelUrl" --yes
} finally {
  Pop-Location
}
Write-Host "Done! Keep this PowerShell / background processes open while Vercel uses your local SSMS TrustHireDB."
