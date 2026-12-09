# TrustHire

TrustHire is a job portal designed to connect students and recruiters while protecting job seekers from fake job postings, unverified recruiters, and registration-fee scams.

## Repository Structure

- `TrustHire.Client/` — Static frontend (HTML5, CSS3, Vanilla JavaScript)
- `TrustHire.API/` — ASP.NET Core 11.0 Web API with Entity Framework Core and SQL Server
- `scripts/build-client.mjs` — Static build script for Vercel that injects `TRUSTHIRE_API_URL_PRODUCTION`
- `vercel.json` — Vercel static deployment configuration

## Local Development

See `TrustHire.API/DEPLOYMENT.md` for production configuration and security guidelines.

1. Start `TrustHire.API` (with SQL Server connection string & JWT secrets configured in ASP.NET User Secrets):
   ```powershell
   cd TrustHire.API
   dotnet run --launch-profile http
   ```
   API runs at `http://localhost:5204` (`/api/health`).

2. Serve `TrustHire.Client`:
   ```powershell
   cd TrustHire.Client
   py -m http.server 5500 --bind 127.0.0.1
   ```
   Open `http://localhost:5500/index.html`.

## Deployment

### 1. Frontend on Vercel (`TrustHire.Client`)
- Connect the GitHub repository in Vercel (uses root `vercel.json`).
- Once `TrustHire.API` is hosted over HTTPS, add the Vercel environment variable:
  - `TRUSTHIRE_API_URL_PRODUCTION=https://<your-api-domain>`
- Redeploy Vercel so `scripts/build-client.mjs` injects the API URL into `dist/index.html`.

### 2. Backend (`TrustHire.API`) + SQL Server
Vercel does not run ASP.NET Core or SQL Server, so `TrustHire.API` includes a production `TrustHire.API/Dockerfile` for container/PaaS hosting (Azure Container Apps / App Service, Render, Railway, or Fly.io) alongside a managed SQL Server database (e.g. Azure SQL Database).

Configure the environment variables listed in `TrustHire.API/.env.example`:
- `ASPNETCORE_ENVIRONMENT=Production`
- `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true`
- `AllowedHosts=<your-api-hostname>`
- `Cors__AllowedOrigin=https://<your-vercel-domain>`
- `ConnectionStrings__DefaultConnection=<production-sql-server-connection-string>`
- `Jwt__Issuer`, `Jwt__Audience`, `Jwt__SigningKey` (32+ bytes)
