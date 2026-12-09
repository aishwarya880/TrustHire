# TrustHire

TrustHire is a job portal designed to connect students and recruiters while protecting job seekers from fake job postings, unverified recruiters, and registration-fee scams.

## Repository Structure

- `TrustHire.Client/` — Static frontend (HTML5, CSS3, Vanilla JavaScript)
- `TrustHire.API/` — ASP.NET Core 11.0 Web API with Entity Framework Core and SQL Server
- `TrustHire.API/database/schema.sql` — Reviewed SQL Server DDL generated from `TrustHireDbContext` for initializing a fresh Production database
- `scripts/build-client.mjs` — Static build script for Vercel that injects `TRUSTHIRE_API_URL_PRODUCTION`
- `vercel.json` — Vercel static deployment configuration
- `render.yaml` — Render Docker Web Service blueprint for `TrustHire.API`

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

## Production Deployment

### 1. Frontend on Vercel (`TrustHire.Client`)
- Live URL: `https://trusthire-gamma.vercel.app` (connected to `aishwarya880/TrustHire` via `vercel.json`).
- Once `TrustHire.API` is hosted over HTTPS, set the Vercel environment variable:
  - `TRUSTHIRE_API_URL_PRODUCTION=https://<your-api-domain>`
- Redeploy Vercel so `scripts/build-client.mjs` injects the live API URL into `dist/index.html`.

### 2. Provision Production SQL Server Database
`TrustHire.API`'s EF Core migration history starts from an existing schema baseline, so for a **brand-new** SQL Server database (such as Azure SQL Database):
1. Create the empty database (e.g. `TrustHireDB`).
2. Run `TrustHire.API/database/schema.sql` against that database (via Azure Query Editor, SSMS, or `sqlcmd`).

### 3. Host `TrustHire.API` (Render / Railway / Azure)
Vercel does not host ASP.NET Core 11 or SQL Server. Deploy `TrustHire.API/Dockerfile` (root directory `TrustHire.API`) using:
- **Render** (connect `aishwarya880/TrustHire` using `render.yaml`), or
- **Railway** / **Azure Container Apps** / **Azure App Service**.

Set these required environment variables (see `TrustHire.API/.env.example`):
- `ASPNETCORE_ENVIRONMENT=Production`
- `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true`
- `AllowedHosts=<your-api-hostname>` (e.g. `trusthire-api.onrender.com`)
- `Cors__AllowedOrigin=https://trusthire-gamma.vercel.app`
- `ConnectionStrings__DefaultConnection=<production-sql-server-connection-string>`
- `Jwt__Issuer=TrustHire.API`
- `Jwt__Audience=TrustHire.Client`
- `Jwt__TokenLifetimeMinutes=60`
- `Jwt__SigningKey=<random-secret-at-least-32-bytes>`
