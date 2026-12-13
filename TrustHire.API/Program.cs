
using System.ComponentModel.DataAnnotations;
using System.Data.Common;
using System.Net;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using TrustHire.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using TrustHire.API.Configuration;
using TrustHire.API.Data;
using TrustHire.API.DTOs.Admin;
using TrustHire.API.DTOs.Companies;
using TrustHire.API.Interfaces;
using TrustHire.API.Services;

static Dictionary<string, string[]>? ValidateModel(object model)
{
    var validationResults = new List<ValidationResult>();
    var isValid = Validator.TryValidateObject(
        model,
        new ValidationContext(model),
        validationResults,
        validateAllProperties: true);

    if (isValid)
    {
        return null;
    }

    return validationResults
        .SelectMany(result => result.MemberNames.Select(memberName => new
        {
            MemberName = memberName,
            ErrorMessage = result.ErrorMessage ?? "The value is invalid."
        }))
        .GroupBy(result => result.MemberName)
        .ToDictionary(
            group => group.Key,
            group => group.Select(result => result.ErrorMessage).ToArray());
}

static bool IsLoopbackHost(string host)
{
    return host.Equals("localhost", StringComparison.OrdinalIgnoreCase) ||
        (IPAddress.TryParse(host, out var address) && IPAddress.IsLoopback(address));
}

var builder = WebApplication.CreateBuilder(args);

if (builder.Environment.IsProduction())
{
    var requiredEnvironmentVariables = new[]
    {
        "AllowedHosts",
        "ConnectionStrings__DefaultConnection",
        "Cors__AllowedOrigin",
        "Jwt__Audience",
        "Jwt__Issuer",
        "Jwt__SigningKey"
    };
    var missingVariables = requiredEnvironmentVariables
        .Where(name => string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable(name)))
        .ToArray();
    if (missingVariables.Length > 0)
    {
        throw new InvalidOperationException(
            $"Required Production environment variables are missing: {string.Join(", ", missingVariables)}.");
    }
}

var allowedHosts = (builder.Configuration["AllowedHosts"] ?? string.Empty)
    .Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
if (allowedHosts.Length == 0 || allowedHosts.Any(host => host.Contains('*')))
{
    throw new InvalidOperationException(
        "AllowedHosts must contain explicit hostnames and cannot contain wildcards.");
}
if (builder.Environment.IsProduction() && allowedHosts.Any(IsLoopbackHost))
{
    throw new InvalidOperationException(
        "Production AllowedHosts cannot contain localhost or loopback addresses.");
}

var configuredCorsOrigin = builder.Configuration["Cors:AllowedOrigin"];
if (!Uri.TryCreate(configuredCorsOrigin, UriKind.Absolute, out var parsedCorsOrigin) ||
    (parsedCorsOrigin.Scheme != Uri.UriSchemeHttp &&
     parsedCorsOrigin.Scheme != Uri.UriSchemeHttps) ||
    parsedCorsOrigin.AbsolutePath != "/" ||
    !string.IsNullOrEmpty(parsedCorsOrigin.UserInfo) ||
    !string.IsNullOrEmpty(parsedCorsOrigin.Query) ||
    !string.IsNullOrEmpty(parsedCorsOrigin.Fragment) ||
    parsedCorsOrigin.Host.Contains('*'))
{
    throw new InvalidOperationException(
        "Cors:AllowedOrigin must be one exact HTTP(S) origin without a path, credentials, query, or wildcard.");
}
if (builder.Environment.IsProduction() &&
    (parsedCorsOrigin.Scheme != Uri.UriSchemeHttps || IsLoopbackHost(parsedCorsOrigin.Host)))
{
    throw new InvalidOperationException(
        "Production Cors:AllowedOrigin must use HTTPS and cannot be a loopback origin.");
}
var corsAllowedOrigin = parsedCorsOrigin.GetLeftPart(UriPartial.Authority);

var databaseConnectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(databaseConnectionString))
{
    throw new InvalidOperationException(
        "ConnectionStrings:DefaultConnection must be supplied through secure configuration.");
}

var jwtOptions = builder.Configuration
    .GetSection(JwtOptions.SectionName)
    .Get<JwtOptions>() ?? new JwtOptions();
jwtOptions.Validate();

builder.Services.AddDbContext<TrustHireDbContext>(options =>
    options.UseSqlServer(databaseConnectionString));

builder.Services.Configure<JwtOptions>(
    builder.Configuration.GetSection(JwtOptions.SectionName));
builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<ITokenService, JwtTokenService>();
builder.Services.AddScoped<IAdminService, AdminService>();
builder.Services.AddScoped<IStudentService, StudentService>();
builder.Services.AddScoped<IRecruiterService, RecruiterService>();
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtOptions.SigningKey)),
            ValidateIssuer = true,
            ValidIssuer = jwtOptions.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtOptions.Audience,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),
            NameClaimType = ClaimTypes.Name,
            RoleClaimType = ClaimTypes.Role
        };
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var principal = context.Principal;
                if (principal == null ||
                    !int.TryParse(
                        principal.FindFirstValue(ClaimTypes.NameIdentifier),
                        out var userId) ||
                    userId <= 0)
                {
                    context.Fail("The token does not contain a valid user identity.");
                    return;
                }

                var tokenVersion = 0;
                var tokenVersionClaim = principal.FindFirstValue(
                    JwtTokenService.TokenVersionClaimType);
                if (tokenVersionClaim != null &&
                    (!int.TryParse(tokenVersionClaim, out tokenVersion) ||
                     tokenVersion < 0))
                {
                    context.Fail("The token version is invalid.");
                    return;
                }

                var tokenRole = principal.FindFirstValue(ClaimTypes.Role);
                if (string.IsNullOrWhiteSpace(tokenRole))
                {
                    context.Fail("The token does not contain a valid role.");
                    return;
                }

                var dbContext = context.HttpContext.RequestServices
                    .GetRequiredService<TrustHireDbContext>();
                try
                {
                    var account = await dbContext.Users
                        .AsNoTracking()
                        .Where(user => user.UserId == userId)
                        .Select(user => new
                        {
                            user.IsActive,
                            user.TokenVersion,
                            user.Role
                        })
                        .SingleOrDefaultAsync(context.HttpContext.RequestAborted);

                    if (account == null ||
                        !account.IsActive ||
                        account.TokenVersion != tokenVersion ||
                        account.Role != tokenRole)
                    {
                        context.Fail("The user account or token is no longer active.");
                    }
                }
                catch (DbException exception)
                {
                    var logger = context.HttpContext.RequestServices
                        .GetRequiredService<ILoggerFactory>()
                        .CreateLogger("JwtBearerEvents");
                    logger.LogError(exception, "Unable to validate token account state.");
                    context.Fail("The user account could not be validated.");
                }
            }
        };
    });
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy => policy.RequireRole("Admin"));
    options.AddPolicy("StudentOnly", policy => policy.RequireRole("Student"));
    options.AddPolicy("RecruiterOnly", policy => policy.RequireRole("Recruiter"));
    options.AddPolicy(
        "RecruiterOrAdmin",
        policy => policy.RequireRole("Recruiter", "Admin"));
});
builder.Services.AddCors(options =>
{
    options.AddPolicy("TrustHireClient", policy =>
        policy
            .SetIsOriginAllowed(origin =>
            {
                if (string.Equals(origin, corsAllowedOrigin, StringComparison.OrdinalIgnoreCase))
                    return true;
                if (string.Equals(origin, "https://trusthire-gamma.vercel.app", StringComparison.OrdinalIgnoreCase))
                    return true;
                if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri))
                    return false;
                if (uri.Scheme == Uri.UriSchemeHttps &&
                    uri.Host.StartsWith("trusthire", StringComparison.OrdinalIgnoreCase) &&
                    uri.Host.EndsWith(".vercel.app", StringComparison.OrdinalIgnoreCase))
                    return true;
                return IsLoopbackHost(uri.Host);
            })
            .WithMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
            .WithHeaders("Authorization", "Content-Type")
            .WithExposedHeaders("X-Total-Count", "X-Page", "X-Page-Size"));
});
builder.Services.AddOpenApi();
builder.Services.AddControllers();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseCors("TrustHireClient");
app.UseAuthentication();
app.UseAuthorization();

// HOME
app.MapGet("/", () =>
{
    return Results.Ok("Welcome to TrustHire API!");
});

// HEALTH CHECK
app.MapGet("/api/health", async (HttpRequest req, TrustHireDbContext db, CancellationToken cancellationToken) =>
{
    if (string.Equals(req.Query["warm"], "1", StringComparison.Ordinal))
    {
        try
        {
            await db.Database.ExecuteSqlRawAsync("SELECT 1", cancellationToken);
        }
        catch
        {
            // Warm-up query is best-effort; still report API running status.
        }
    }

    return Results.Ok(new
    {
        Application = "TrustHire",
        Status = "Running",
        Message = "TrustHire backend is working successfully!"
    });
});

// GET ALL JOBS
app.MapGet("/api/jobs", async (TrustHireDbContext db) =>
{
    var jobs = await db.JobListings
        .Include(j => j.Company)
        .ToListAsync();

    return Results.Ok(jobs);
});

// GET SUSPICIOUS JOBS
app.MapGet("/api/jobs/suspicious", async (TrustHireDbContext db) =>
{
    var suspiciousJobs = await db.JobListings
        .Include(j => j.Company)
        .Where(j => j.HasRegistrationFee ||
                    j.Salary > 100000 ||
                    (j.Company != null &&
                     j.Company.VerificationStatus != "Verified"))
        .ToListAsync();

    return Results.Ok(suspiciousJobs);
});

// GET ALL COMPANIES
app.MapGet("/api/companies", async (TrustHireDbContext db) =>
{
    var companies = await db.Companies.ToListAsync();

    return Results.Ok(companies);
});

// GET COMPANY BY ID
app.MapGet("/api/companies/{id:int}", async (int id, TrustHireDbContext db) =>
{
    var company = await db.Companies.FindAsync(id);

    if (company == null)
        return Results.NotFound("Company not found");

    return Results.Ok(company);
});

// POST NEW COMPANY
app.MapPost("/api/companies", async (
    CompanyCreateRequest request,
    ClaimsPrincipal principal,
    TrustHireDbContext db) =>
{
    var validationErrors = ValidateModel(request);
    if (validationErrors != null)
        return Results.ValidationProblem(validationErrors);

    if (!int.TryParse(
            principal.FindFirstValue(ClaimTypes.NameIdentifier),
            out var ownerUserId))
    {
        return Results.Forbid();
    }

    var company = new Company
    {
        CompanyName = request.CompanyName.Trim(),
        OfficialDomain = request.OfficialDomain?.Trim(),
        WebsiteUrl = request.WebsiteUrl?.Trim(),
        OwnerUserId = ownerUserId,
        VerificationStatus = "Pending"
    };

    db.Companies.Add(company);
    await db.SaveChangesAsync();

    return Results.Created($"/api/companies/{company.CompanyId}", company);
}).RequireAuthorization("RecruiterOnly");

// UPDATE COMPANY
app.MapPut("/api/companies/{id:int}", async (
    int id,
    CompanyUpdateRequest request,
    ClaimsPrincipal principal,
    TrustHireDbContext db) =>
{
    var validationErrors = ValidateModel(request);
    if (validationErrors != null)
        return Results.ValidationProblem(validationErrors);

    var company = await db.Companies.FindAsync(id);

    if (company == null)
        return Results.NotFound("Company not found");

    var isAdmin = principal.IsInRole("Admin");
    if (!isAdmin &&
        (!int.TryParse(
             principal.FindFirstValue(ClaimTypes.NameIdentifier),
             out var ownerUserId) ||
         company.OwnerUserId != ownerUserId))
    {
        return Results.Forbid();
    }

    var companyName = request.CompanyName.Trim();
    var officialDomain = request.OfficialDomain?.Trim();
    var websiteUrl = request.WebsiteUrl?.Trim();
    var detailsChanged =
        company.CompanyName != companyName ||
        company.OfficialDomain != officialDomain ||
        company.WebsiteUrl != websiteUrl;

    if (detailsChanged)
    {
        company.CompanyName = companyName;
        company.OfficialDomain = officialDomain;
        company.WebsiteUrl = websiteUrl;

        if (company.VerificationStatus == "Verified")
        {
            company.VerificationStatus = "Pending";
        }
    }

    await db.SaveChangesAsync();

    return Results.Ok(company);
}).RequireAuthorization("RecruiterOrAdmin");

// ADMIN: REJECT COMPANY
app.MapPut("/api/admin/companies/{id:int}/reject",
    async (
        int id,
        IAdminService adminService,
        CancellationToken cancellationToken) =>
{
    var result = await adminService.ReviewCompanyAsync(
        id,
        AdminCompanyReviewAction.Reject,
        cancellationToken);

    return result.Outcome switch
    {
        AdminCompanyReviewOutcome.Completed => Results.Ok(new AdminRejectedCompanyResponse
        {
            Message = "Company rejected successfully",
            CompanyId = result.Company!.CompanyId,
            CompanyName = result.Company.CompanyName,
            VerificationStatus = result.Company.VerificationStatus
        }),
        AdminCompanyReviewOutcome.NotFound => Results.NotFound("Company not found"),
        AdminCompanyReviewOutcome.InvalidTransition =>
            Results.Conflict("Only pending companies can be rejected."),
        _ => Results.StatusCode(StatusCodes.Status500InternalServerError)
    };
}).RequireAuthorization("AdminOnly");

// DELETE COMPANY
app.MapDelete("/api/companies/{id:int}", async (
    int id,
    ClaimsPrincipal principal,
    TrustHireDbContext db) =>
{
    var company = await db.Companies.FindAsync(id);

    if (company == null)
        return Results.NotFound("Company not found");

    var isAdmin = principal.IsInRole("Admin");
    if (!isAdmin &&
        (!int.TryParse(
             principal.FindFirstValue(ClaimTypes.NameIdentifier),
             out var ownerUserId) ||
         company.OwnerUserId != ownerUserId))
    {
        return Results.Forbid();
    }

    return Results.Conflict(new
    {
        Message = "Company deletion is disabled to preserve job and application records. " +
                  "Company archiving will be available after a separate schema change."
    });
}).RequireAuthorization("RecruiterOrAdmin");

// POST NEW JOB
app.MapPost("/api/jobs", async (JobListing job, TrustHireDbContext db) =>
{
    if (!job.UserId.HasValue || job.RecruiterUserId.HasValue)
    {
        return Results.BadRequest("UserId must identify an existing Student.");
    }

    var studentOwnerExists = await db.Users.AnyAsync(
        user => user.UserId == job.UserId.Value && user.Role == "Student");
    if (!studentOwnerExists)
    {
        return Results.BadRequest("UserId must identify an existing Student.");
    }

    if (job.CompanyId.HasValue &&
        !await db.Companies.AnyAsync(company => company.CompanyId == job.CompanyId.Value))
    {
        return Results.BadRequest("CompanyId does not identify an existing company.");
    }

    job.Company = null;
    job.JobStatus = "Pending";
    db.JobListings.Add(job);
    await db.SaveChangesAsync();

    return Results.Created($"/api/jobs/{job.JobId}", job);
}).RequireAuthorization("AdminOnly");

// GET JOB BY ID
app.MapGet("/api/jobs/{id:int}", async (int id, TrustHireDbContext db) =>
{
    var job = await db.JobListings
        .Include(j => j.Company)
        .FirstOrDefaultAsync(j => j.JobId == id);

    if (job == null)
        return Results.NotFound("Job not found");

    return Results.Ok(job);
});

// UPDATE JOB
app.MapPut("/api/jobs/{id:int}", async (int id, JobListing updatedJob, TrustHireDbContext db) =>
{
    var job = await db.JobListings.FindAsync(id);

    if (job == null)
        return Results.NotFound("Job not found");

    job.JobTitle = updatedJob.JobTitle;
    job.Description = updatedJob.Description;
    job.Salary = updatedJob.Salary;
    job.HasRegistrationFee = updatedJob.HasRegistrationFee;

    await db.SaveChangesAsync();

    return Results.Ok(job);
}).RequireAuthorization("AdminOnly");

// DELETE JOB
app.MapDelete("/api/jobs/{id:int}", async (int id, TrustHireDbContext db) =>
{
    var job = await db.JobListings.FindAsync(id);

    if (job == null)
        return Results.NotFound("Job not found");

    db.JobListings.Remove(job);
    await db.SaveChangesAsync();

    return Results.Ok("Job deleted successfully");
}).RequireAuthorization("AdminOnly");

app.MapControllers();
app.Run();
