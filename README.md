# TrustHire

TrustHire is a job portal designed to connect students and recruiters while protecting job seekers from fake job postings, unverified recruiters, and registration-fee scams.

## Repository Structure

- `TrustHire.Client/` — Static frontend (HTML5, CSS3, Vanilla JavaScript)
- `api/` — Vercel Serverless API (`Node.js` + `pg`) connected to Neon Postgres for live `trusthire-gamma.vercel.app` deployments
- `TrustHire.API/` — ASP.NET Core 11.0 Web API with Entity Framework Core and SQL Server (for local development or Docker/Azure/Render hosting)
- `TrustHire.API/database/schema.sql` — SQL Server DDL generated from `TrustHireDbContext` for initializing a fresh SQL Server database
- `scripts/build-client.mjs` — Static build script for Vercel that injects `TRUSTHIRE_API_URL_PRODUCTION`
- `vercel.json` — Vercel static + serverless deployment configuration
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

## Vercel Deployment (Frontend + Neon Postgres Serverless API)

- Live URL: `https://trusthire-gamma.vercel.app`
- `api/[...route].mjs` implements the TrustHire Auth, Student, Recruiter, and Admin endpoints backed by Neon Postgres (`DATABASE_URL` / `POSTGRES_URL`).
- Required Vercel environment variables:
  - `TRUSTHIRE_API_URL_PRODUCTION=https://trusthire-gamma.vercel.app`
  - `CORS_ALLOWED_ORIGIN=https://trusthire-gamma.vercel.app`
  - `JWT_SIGNING_KEY` (32+ byte secret)
  - `DATABASE_URL` / `POSTGRES_URL` (provided by the Vercel Neon integration)

## Optional: Standalone `TrustHire.API` (ASP.NET Core + SQL Server)

If you prefer hosting the C# backend separately (Azure Container Apps / App Service, Render via `render.yaml`, or Railway):
1. Initialize an empty SQL Server database with `TrustHire.API/database/schema.sql`.
2. Deploy `TrustHire.API/Dockerfile` with the variables in `TrustHire.API/.env.example`.
3. Update `TRUSTHIRE_API_URL_PRODUCTION` in Vercel to point to your standalone API origin and redeploy.
