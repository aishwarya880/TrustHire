# TrustHire deployment preparation

This document describes deployment configuration only. No deployment, database connection, or migration is performed by these instructions.

## Frontend runtime configuration

The static frontend selects its API URL by hostname:

- `localhost`, `127.0.0.1`, and `file:` use the Development URL from `trusthire-api-url-development` in `index.html`.
- Other hosts use the Production URL from `trusthire-api-url-production`.

The Production value is intentionally empty in source. The static-hosting build must render it from the non-secret `TRUSTHIRE_API_URL_PRODUCTION` deployment variable. Set it to the API's HTTPS origin, for example `https://api.<your-domain>`. The frontend rejects a missing URL and rejects non-HTTPS production URLs; it never falls back to localhost in production.

Serve `index.html`, `config.js`, `api.js`, `script.js`, and `style.css` from the same application root. The current application uses hash routes (`#/...`), so dashboard routes do not require server-side path rewrites; serve `/` as `index.html`. Configure an index fallback if hosting or future routing introduces path-based URLs.

The checked-in Production API URL is intentionally blank. `config.js` reads the value from the `trusthire-api-url-production` meta tag; browser JavaScript cannot read hosting environment variables directly. Before publishing a static artifact, the build pipeline must substitute the non-secret `TRUSTHIRE_API_URL_PRODUCTION` value into that tag in the artifact copy, then verify the resulting URL is HTTPS. Do not write a real production hostname into a shared source branch unless that is the chosen release policy.

## Hosting comparison

| Layer | Option | Advantages | Trade-offs |
| --- | --- | --- | --- |
| Frontend | Managed static hosting (for example Azure Static Web Apps or Cloudflare Pages) | Low operational overhead, CDN/TLS/custom domains, well suited to the static HTML/CSS/JS client | Build pipeline must inject the Production API URL; configure exact API CORS origin |
| Frontend | Object storage plus CDN | Simple static asset delivery and cache control | More manual routing, TLS, invalidation, and URL-injection setup |
| Frontend | IIS | Convenient when Windows hosting already exists | Requires patching, TLS, caching, and static-file operations |
| Backend | Managed ASP.NET hosting (for example Azure App Service) | Direct .NET hosting, managed TLS, environment settings, health monitoring, deployment slots | Provider-specific configuration and cost; trusted forwarded headers may be needed behind TLS termination |
| Backend | Container hosting (for example Azure Container Apps) | Flexible runtime, ingress, scaling, and secret integration | Requires a maintained container image and more release/observability setup |
| Backend | IIS on a managed Windows VM | Maximum Windows/IIS control and compatibility | Highest patching, backup, monitoring, and availability responsibility |

A low-operations candidate is managed static hosting for the client plus managed ASP.NET hosting for the API, with a separately provisioned managed SQL Server database. This is a candidate only; select providers, region, cost tier, DNS, and data residency before deployment.

## API environment configuration

The API reads its SQL Server connection string from `ConnectionStrings:DefaultConnection`, and its JWT signing key from `Jwt:SigningKey`. Neither value belongs in source-controlled settings. Development may use ASP.NET User Secrets; Production must provide environment variables through the hosting platform's secret/configuration facility:

| Environment variable | Purpose |
| --- | --- |
| `ASPNETCORE_ENVIRONMENT` | Set to `Production` |
| `ConnectionStrings__DefaultConnection` | Production SQL Server connection string from a secret provider |
| `Jwt__SigningKey` | Random secret of at least 32 UTF-8 bytes from a secret provider |
| `Jwt__Issuer` | Production JWT issuer |
| `Jwt__Audience` | Production JWT audience |
| `Jwt__TokenLifetimeMinutes` | Token lifetime, 1–1440 minutes |
| `Cors__AllowedOrigin` | Exact frontend origin, e.g. `https://app.<your-domain>` |
| `AllowedHosts` | Exact API hostname(s), semicolon-separated; never `*` |

Use a least-privilege SQL identity and encrypted SQL transport (`Encrypt=True;TrustServerCertificate=False`). Do not reuse the development database or development credentials. Production startup requires the database connection, JWT signing key, issuer, audience, CORS origin, and AllowedHosts to be provided via environment variables. It rejects wildcard or loopback production hosts and non-HTTPS/loopback CORS origins.

The CORS policy permits `GET`, `POST`, `PUT`, and `DELETE`; `Authorization` and `Content-Type`; and exposes `X-Total-Count`, `X-Page`, and `X-Page-Size`. Preserve these requirements when configuring a gateway or CDN.

## HTTPS and reverse proxies

Serve both frontend and API over HTTPS in Production. `UseHttpsRedirection` is enabled. If TLS terminates at a reverse proxy, configure forwarded-protocol handling before HTTPS redirection and trust only the actual proxy addresses/networks; do not trust arbitrary forwarded headers. Verify the API sees the original HTTPS scheme to avoid redirect loops. Configure the platform's health probe to reach `/api/health`.

## Database provisioning and migration safety

The checked-in migration chain is not a blank-database bootstrap:

1. `20261208121146_InitialCreate` has empty `Up` and `Down` methods.
2. `20261208125336_ConfigureSalaryPrecision` is a no-op that assumes the existing salary column is already `decimal(12,2)`.
3. `20261208180951_AddJobStatusClean` alters the pre-existing `JobListings` table.
4. `20261209050904_AddCompanyOwnershipApplicationsBookmarks` alters existing tables and adds indexes/foreign keys before creating `Applications` and `Bookmarks`.
5. `20261209083217_AddRecruiterJobOwnership` alters `JobListings` and adds a foreign key to the pre-existing `Users` table.
6. `20261209103819_AddUserAccountStatus` alters the pre-existing `Users` table.

Do not run `dotnet ef database update` against an empty Production database or assume an idempotent script makes this chain safe. Before any Production change:

1. Obtain separate authorization for a read-only schema and migration-history review of the intended Production database.
2. Take and verify a restorable backup; rehearse against an isolated, disposable copy without production credentials.
3. Compare the actual schema and `__EFMigrationsHistory` with the EF model and migration chain. Establish whether the existing schema is a valid baseline; do not stamp migration history unless equivalence is proven.
4. If the schema predates or diverges from the migration chain, prepare a reviewed baseline/schema-reconciliation plan or a DBA-reviewed bootstrap script. Test the exact script against a disposable database with representative constraints and data.
5. Only after a separately approved maintenance window, apply the reviewed, versioned SQL/migration plan, verify schema and application health, and retain a tested rollback/restore plan. Never copy E2E records into Production.

## Release layout and checklist

The correct TrustHire project root is the parent directory containing sibling `TrustHire.Client` and `TrustHire.API` folders. The current Git root resolves to `C:\`, and the project sources are reported as untracked; there is no `.git` directory or solution file in the project parent. Do not use `C:\` as the release repository root. Establish or clone the intended repository at the TrustHire parent, review the complete source, and only then stage files. The parent and project `.gitignore` files exclude the generated release copy, build outputs, local databases, secrets, and temporary files.

## Staging procedure (instructions only)

1. Use distinct staging frontend/API hostnames, a staging-only SQL Server database, and staging-only secret values. Never point staging at Production or reuse Production credentials.
2. Build the API in Release configuration and publish its artifact to the selected staging host. Configure `ASPNETCORE_ENVIRONMENT=Production` for a production-like staging run and supply the required configuration through the host's secret/environment facility. Do not run EF migrations as part of this procedure until the staging schema baseline is separately approved and verified.
3. Copy the static client to a clean artifact directory. Substitute the staging API HTTPS origin into `trusthire-api-url-production` in that copy using the pipeline's protected/non-secret staging setting. Confirm `config.js` selects it and that missing or non-HTTPS values fail closed.
4. Configure the API's exact staging CORS origin and hostname allowlist. Configure TLS, health probes, and trusted forwarded-protocol handling if TLS terminates before the API.
5. Run syntax checks and the API Release build, then smoke-test `/api/health`, CORS preflight, pagination response headers, authentication, and one representative read/write workflow for each role against staging only.
6. Archive the tested frontend artifact, API artifact, and non-secret deployment manifest. Record the deployed versions and the previous known-good artifact references for rollback.

### Rollback checklist

- [ ] Stop or pause further rollout; capture deployment logs and the failing version identifiers.
- [ ] Restore the previous frontend asset artifact and invalidate the affected CDN cache.
- [ ] Restore the previous API artifact and its matching non-secret settings; restore secrets from the approved secret manager, never from source or logs.
- [ ] Verify API health, HTTPS, CORS, authentication, and representative role workflows.
- [ ] If a separately approved schema change was involved, do not assume application rollback reverses it. Follow the verified database backup/restore or DBA-reviewed forward-fix plan and preserve the required audit records.
- [ ] Confirm service recovery and document the cause before attempting another rollout.

Before release:

- [ ] Establish a tracked repository baseline and review the complete source diff.
- [ ] Verify the release pipeline injects `TRUSTHIRE_API_URL_PRODUCTION` into the artifact copy and does not leave the Production meta value blank.
- [ ] Set all required API Production variables in a secret manager/environment; verify no secrets are in artifacts or logs.
- [ ] Set exact HTTPS CORS origin and API `AllowedHosts`; verify browser preflight and pagination-header exposure.
- [ ] Configure TLS, reverse-proxy forwarded headers (if applicable), health probes, and static-host index fallback.
- [ ] Approve and rehearse the database schema strategy on a disposable copy; do not rely on the current migrations to create a blank schema.
- [ ] Run Release build, JavaScript checks, authenticated staging E2E tests, and operational/security checks.
- [ ] Obtain explicit deployment and any Production database-change approval before publishing or applying schema changes.
