import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const clientDir = path.join(repoRoot, "TrustHire.Client");
const outDir = path.join(repoRoot, "dist");

const staticFiles = ["index.html", "config.js", "api.js", "script.js", "style.css"];

function escapeAttr(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function validateProductionApiUrl(raw) {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";

  const url = new URL(trimmed);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
    throw new Error("TRUSTHIRE_API_URL_PRODUCTION must be a clean https:// origin URL.");
  }
  return url.toString().replace(/\/+$/, "");
}

const prodApiUrl = validateProductionApiUrl(process.env.TRUSTHIRE_API_URL_PRODUCTION);

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const file of staticFiles) {
  const src = path.join(clientDir, file);
  const dest = path.join(outDir, file);
  if (file === "index.html") {
    let html = fs.readFileSync(src, "utf8");
    const metaPattern = /(<meta\s+name="trusthire-api-url-production"\s+content=")[^"]*(")/i;
    if (!metaPattern.test(html)) {
      throw new Error("Could not locate trusthire-api-url-production meta tag in index.html.");
    }
    html = html.replace(metaPattern, `$1${escapeAttr(prodApiUrl)}$2`);
    fs.writeFileSync(dest, html, "utf8");
  } else {
    fs.copyFileSync(src, dest);
  }
}

const assetsSrc = path.join(clientDir, "assets");
if (fs.existsSync(assetsSrc)) {
  fs.cpSync(assetsSrc, path.join(outDir, "assets"), { recursive: true });
}

if (prodApiUrl) {
  console.log(`Built TrustHire.Client into dist/ with production API URL: ${prodApiUrl}`);
} else {
  console.warn(
    "Built TrustHire.Client into dist/ without TRUSTHIRE_API_URL_PRODUCTION; " +
      "set it in Vercel Environment Variables once TrustHire.API is hosted."
  );
}
