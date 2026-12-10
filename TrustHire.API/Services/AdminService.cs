using System.Data;
using Microsoft.EntityFrameworkCore;
using System.Linq.Expressions;
using TrustHire.API.Data;
using TrustHire.API.DTOs.Admin;
using TrustHire.API.Interfaces;
using TrustHire.API.Models;

namespace TrustHire.API.Services
{
    public class AdminService : IAdminService
    {
        private static readonly Expression<Func<JobListing, bool>> SuspiciousJobFilter =
            job => job.HasRegistrationFee ||
                   job.Salary > 100000 ||
                   (job.Company != null &&
                    job.Company.VerificationStatus != "Verified");

        private readonly TrustHireDbContext _dbContext;

        public AdminService(TrustHireDbContext dbContext)
        {
            _dbContext = dbContext;
        }

        public async Task<AdminDashboardResponse> GetDashboardAsync(
            CancellationToken cancellationToken)
        {
            return new AdminDashboardResponse
            {
                TotalJobs = await _dbContext.JobListings.CountAsync(cancellationToken),
                TotalCompanies = await _dbContext.Companies.CountAsync(cancellationToken),
                VerifiedCompanies = await _dbContext.Companies
                    .CountAsync(
                        company => company.VerificationStatus == "Verified",
                        cancellationToken),
                PendingCompanies = await _dbContext.Companies
                    .CountAsync(
                        company => company.VerificationStatus == "Pending",
                        cancellationToken),
                SuspiciousJobs = await _dbContext.JobListings
                    .CountAsync(SuspiciousJobFilter, cancellationToken)
            };
        }

        public Task<AdminJobPageResult> GetJobsAsync(
            string? status,
            string? search,
            int page,
            int pageSize,
            CancellationToken cancellationToken)
        {
            return GetJobPageAsync(
                status,
                search,
                page,
                pageSize,
                suspiciousOnly: false,
                cancellationToken);
        }

        public Task<AdminJobPageResult> GetSuspiciousJobsAsync(
            string? status,
            string? search,
            int page,
            int pageSize,
            CancellationToken cancellationToken)
        {
            return GetJobPageAsync(
                status,
                search,
                page,
                pageSize,
                suspiciousOnly: true,
                cancellationToken);
        }

        public async Task<AdminJobResponse?> GetJobAsync(
            int jobId,
            CancellationToken cancellationToken)
        {
            var job = await _dbContext.JobListings
                .AsNoTracking()
                .Include(existingJob => existingJob.Company)
                .FirstOrDefaultAsync(
                    existingJob => existingJob.JobId == jobId,
                    cancellationToken);

            return job == null ? null : ToJobResponse(job);
        }

        public async Task<AdminJobReviewResult> ReviewJobAsync(
            int jobId,
            AdminJobReviewAction action,
            CancellationToken cancellationToken)
        {
            var job = await _dbContext.JobListings
                .FirstOrDefaultAsync(
                    existingJob => existingJob.JobId == jobId,
                    cancellationToken);
            if (job == null)
            {
                return new AdminJobReviewResult
                {
                    Outcome = AdminJobReviewOutcome.NotFound
                };
            }

            var targetStatus = action switch
            {
                AdminJobReviewAction.Approve => "Approved",
                AdminJobReviewAction.Reject => "Rejected",
                _ => throw new ArgumentOutOfRangeException(nameof(action), action, null)
            };

            var transitionAllowed = action switch
            {
                AdminJobReviewAction.Approve =>
                    job.JobStatus is "Pending" or "Approved",
                AdminJobReviewAction.Reject =>
                    job.JobStatus is "Pending" or "Approved" or "Rejected",
                _ => false
            };
            if (!transitionAllowed)
            {
                return new AdminJobReviewResult
                {
                    Outcome = AdminJobReviewOutcome.InvalidTransition
                };
            }

            if (job.JobStatus != targetStatus)
            {
                job.JobStatus = targetStatus;
                await _dbContext.SaveChangesAsync(cancellationToken);
            }

            return new AdminJobReviewResult
            {
                Outcome = AdminJobReviewOutcome.Completed
            };
        }

        public async Task<IReadOnlyList<AdminCompanyReviewResponse>> GetCompaniesAsync(
            string? status,
            CancellationToken cancellationToken)
        {
            var companies = _dbContext.Companies
                .AsNoTracking()
                .AsQueryable();

            if (status != null)
            {
                companies = companies.Where(
                    company => company.VerificationStatus == status);
            }

            var records = await companies
                .OrderBy(company => company.CompanyName)
                .ThenBy(company => company.CompanyId)
                .ToListAsync(cancellationToken);

            return records.Select(ToCompanyReviewResponse).ToList();
        }

        public async Task<AdminCompanyReviewResponse?> GetCompanyAsync(
            int companyId,
            CancellationToken cancellationToken)
        {
            var company = await _dbContext.Companies
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    existingCompany => existingCompany.CompanyId == companyId,
                    cancellationToken);

            return company == null ? null : ToCompanyReviewResponse(company);
        }

        public async Task<AdminCompanyReviewResult> ReviewCompanyAsync(
            int companyId,
            AdminCompanyReviewAction action,
            CancellationToken cancellationToken)
        {
            var company = await _dbContext.Companies
                .FirstOrDefaultAsync(
                    existingCompany => existingCompany.CompanyId == companyId,
                    cancellationToken);
            if (company == null)
            {
                return new AdminCompanyReviewResult
                {
                    Outcome = AdminCompanyReviewOutcome.NotFound
                };
            }

            if (company.VerificationStatus != "Pending")
            {
                return new AdminCompanyReviewResult
                {
                    Outcome = AdminCompanyReviewOutcome.InvalidTransition
                };
            }

            company.VerificationStatus = action switch
            {
                AdminCompanyReviewAction.Verify => "Verified",
                AdminCompanyReviewAction.Reject => "Rejected",
                _ => throw new ArgumentOutOfRangeException(nameof(action), action, null)
            };
            await _dbContext.SaveChangesAsync(cancellationToken);

            return new AdminCompanyReviewResult
            {
                Outcome = AdminCompanyReviewOutcome.Completed,
                Company = ToCompanyReviewResponse(company)
            };
        }

        public async Task<AdminPageResult<AdminUserResponse>> GetUsersAsync(
            AdminUserListRequest request,
            CancellationToken cancellationToken)
        {
            var users = _dbContext.Users.AsNoTracking().AsQueryable();

            var role = request.Role?.Trim();
            if (!string.IsNullOrEmpty(role))
            {
                users = users.Where(user => user.Role == role);
            }

            var search = request.Search?.Trim();
            if (!string.IsNullOrEmpty(search))
            {
                users = users.Where(user =>
                    user.FullName.Contains(search) ||
                    user.Email.Contains(search));
            }

            var totalCount = await users.CountAsync(cancellationToken);
            var items = await users
                .OrderBy(user => user.UserId)
                .Skip((request.Page - 1) * request.PageSize)
                .Take(request.PageSize)
                .Select(user => new AdminUserResponse
                {
                    UserId = user.UserId,
                    FullName = user.FullName,
                    Email = user.Email,
                    Role = user.Role,
                    IsActive = user.IsActive,
                    CreatedAt = user.CreatedAt
                })
                .ToListAsync(cancellationToken);

            return new AdminPageResult<AdminUserResponse>
            {
                Items = items,
                TotalCount = totalCount
            };
        }

        public async Task<AdminUserResponse?> GetUserAsync(
            int userId,
            CancellationToken cancellationToken)
        {
            return await _dbContext.Users
                .AsNoTracking()
                .Where(user => user.UserId == userId)
                .Select(user => new AdminUserResponse
                {
                    UserId = user.UserId,
                    FullName = user.FullName,
                    Email = user.Email,
                    Role = user.Role,
                    IsActive = user.IsActive,
                    CreatedAt = user.CreatedAt
                })
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<AdminUserStatusChangeResult> SetUserActiveStatusAsync(
            int userId,
            bool isActive,
            int adminUserId,
            CancellationToken cancellationToken)
        {
            await using var transaction = await _dbContext.Database
                .BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);

            var user = await _dbContext.Users.FirstOrDefaultAsync(
                existingUser => existingUser.UserId == userId,
                cancellationToken);
            if (user == null)
            {
                return new AdminUserStatusChangeResult
                {
                    Outcome = AdminUserStatusChangeOutcome.NotFound
                };
            }

            if (user.IsActive == isActive)
            {
                await transaction.CommitAsync(cancellationToken);
                return new AdminUserStatusChangeResult
                {
                    Outcome = AdminUserStatusChangeOutcome.Completed,
                    User = ToAdminUserResponse(user)
                };
            }

            if (!isActive &&
                user.Role == "Admin" &&
                await _dbContext.Users.CountAsync(
                    existingUser =>
                        existingUser.Role == "Admin" &&
                        existingUser.IsActive,
                    cancellationToken) <= 1)
            {
                return new AdminUserStatusChangeResult
                {
                    Outcome = AdminUserStatusChangeOutcome.LastActiveAdmin
                };
            }

            if (!isActive && userId == adminUserId)
            {
                return new AdminUserStatusChangeResult
                {
                    Outcome = AdminUserStatusChangeOutcome.SelfSuspensionDenied
                };
            }

            user.IsActive = isActive;
            user.TokenVersion = checked(user.TokenVersion + 1);
            await _dbContext.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return new AdminUserStatusChangeResult
            {
                Outcome = AdminUserStatusChangeOutcome.Completed,
                User = ToAdminUserResponse(user)
            };
        }

        public async Task<AdminPageResult<AdminReportResponse>> GetReportsAsync(
            AdminReportListRequest request,
            CancellationToken cancellationToken)
        {
            var reports = _dbContext.Reports.AsNoTracking().AsQueryable();

            if (request.JobId.HasValue)
            {
                reports = reports.Where(report => report.JobId == request.JobId.Value);
            }

            var status = request.Status?.Trim();
            if (!string.IsNullOrEmpty(status))
            {
                reports = reports.Where(report => report.Status == status);
            }

            var search = request.Search?.Trim();
            if (!string.IsNullOrEmpty(search))
            {
                reports = reports.Where(report =>
                    report.Reason.Contains(search) ||
                    (report.Description != null &&
                     report.Description.Contains(search)) ||
                    (report.CompanyName != null &&
                     report.CompanyName.Contains(search)) ||
                    (report.RecruiterEmail != null &&
                     report.RecruiterEmail.Contains(search)) ||
                    (report.JobTitle != null &&
                     report.JobTitle.Contains(search)));
            }

            var totalCount = await reports.CountAsync(cancellationToken);
            var items = await reports
                .OrderByDescending(report => report.CreatedAt)
                .ThenByDescending(report => report.ReportId)
                .Skip((request.Page - 1) * request.PageSize)
                .Take(request.PageSize)
                .Select(report => new AdminReportResponse
                {
                    ReportId = report.ReportId,
                    JobId = report.JobId,
                    UserId = report.UserId,
                    JobTitle = report.JobTitle,
                    CompanyName = report.CompanyName,
                    RecruiterEmail = report.RecruiterEmail,
                    ApplicationUrl = report.ApplicationUrl,
                    Reason = report.Reason,
                    Description = report.Description,
                    SupportingEvidence = report.SupportingEvidence,
                    Status = report.Status,
                    CreatedAt = report.CreatedAt
                })
                .ToListAsync(cancellationToken);

            return new AdminPageResult<AdminReportResponse>
            {
                Items = items,
                TotalCount = totalCount
            };
        }

        public async Task<AdminReportResponse?> GetReportAsync(
            int reportId,
            CancellationToken cancellationToken)
        {
            return await _dbContext.Reports
                .AsNoTracking()
                .Where(report => report.ReportId == reportId)
                .Select(report => new AdminReportResponse
                {
                    ReportId = report.ReportId,
                    JobId = report.JobId,
                    UserId = report.UserId,
                    JobTitle = report.JobTitle,
                    CompanyName = report.CompanyName,
                    RecruiterEmail = report.RecruiterEmail,
                    ApplicationUrl = report.ApplicationUrl,
                    Reason = report.Reason,
                    Description = report.Description,
                    SupportingEvidence = report.SupportingEvidence,
                    Status = report.Status,
                    CreatedAt = report.CreatedAt
                })
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<AdminPageResult<AdminAnalysisResultResponse>>
            GetAnalysisResultsAsync(
                AdminAnalysisResultListRequest request,
                CancellationToken cancellationToken)
        {
            var analyses = _dbContext.AnalysisResults
                .AsNoTracking()
                .AsQueryable();

            if (request.JobId.HasValue)
            {
                analyses = analyses.Where(
                    result => result.JobId == request.JobId.Value);
            }

            var riskLevel = request.RiskLevel?.Trim();
            if (!string.IsNullOrEmpty(riskLevel))
            {
                analyses = analyses.Where(result => result.RiskLevel == riskLevel);
            }

            var totalCount = await analyses.CountAsync(cancellationToken);
            var items = await analyses
                .OrderByDescending(result => result.AnalyzedAt)
                .ThenByDescending(result => result.AnalysisId)
                .Skip((request.Page - 1) * request.PageSize)
                .Take(request.PageSize)
                .Select(result => new AdminAnalysisResultResponse
                {
                    AnalysisId = result.AnalysisId,
                    JobId = result.JobId,
                    JobTitle = result.JobTitle,
                    CompanyName = result.CompanyName,
                    RiskScore = result.RiskScore,
                    RiskLevel = result.RiskLevel,
                    RiskCategory = result.RiskCategory,
                    AnalyzedAt = result.AnalyzedAt
                })
                .ToListAsync(cancellationToken);

            return new AdminPageResult<AdminAnalysisResultResponse>
            {
                Items = items,
                TotalCount = totalCount
            };
        }

        public async Task<AdminAnalysisResultResponse?> GetAnalysisResultAsync(
            int analysisId,
            CancellationToken cancellationToken)
        {
            return await _dbContext.AnalysisResults
                .AsNoTracking()
                .Where(result => result.AnalysisId == analysisId)
                .Select(result => new AdminAnalysisResultResponse
                {
                    AnalysisId = result.AnalysisId,
                    JobId = result.JobId,
                    JobTitle = result.JobTitle,
                    CompanyName = result.CompanyName,
                    RiskScore = result.RiskScore,
                    RiskLevel = result.RiskLevel,
                    RiskCategory = result.RiskCategory,
                    AnalyzedAt = result.AnalyzedAt
                })
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<AdminPageResult<AdminRiskFindingResponse>> GetRiskFindingsAsync(
            AdminRiskFindingListRequest request,
            CancellationToken cancellationToken)
        {
            var findings = _dbContext.RiskFindings
                .AsNoTracking()
                .AsQueryable();

            if (request.AnalysisId.HasValue)
            {
                findings = findings.Where(
                    finding => finding.AnalysisId == request.AnalysisId.Value);
            }

            var ruleName = request.RuleName?.Trim();
            if (!string.IsNullOrEmpty(ruleName))
            {
                findings = findings.Where(finding => finding.RuleName.Contains(ruleName));
            }

            var totalCount = await findings.CountAsync(cancellationToken);
            var items = await findings
                .OrderBy(finding => finding.FindingId)
                .Skip((request.Page - 1) * request.PageSize)
                .Take(request.PageSize)
                .Select(finding => new AdminRiskFindingResponse
                {
                    FindingId = finding.FindingId,
                    AnalysisId = finding.AnalysisId,
                    RuleName = finding.RuleName,
                    Points = finding.Points,
                    Explanation = finding.Explanation
                })
                .ToListAsync(cancellationToken);

            return new AdminPageResult<AdminRiskFindingResponse>
            {
                Items = items,
                TotalCount = totalCount
            };
        }

        public async Task<AdminRiskFindingResponse?> GetRiskFindingAsync(
            int findingId,
            CancellationToken cancellationToken)
        {
            return await _dbContext.RiskFindings
                .AsNoTracking()
                .Where(finding => finding.FindingId == findingId)
                .Select(finding => new AdminRiskFindingResponse
                {
                    FindingId = finding.FindingId,
                    AnalysisId = finding.AnalysisId,
                    RuleName = finding.RuleName,
                    Points = finding.Points,
                    Explanation = finding.Explanation
                })
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<AdminPageResult<AdminApplicationResponse>> GetApplicationsAsync(
            AdminApplicationListRequest request,
            CancellationToken cancellationToken)
        {
            var applications =
                from application in _dbContext.Applications.AsNoTracking()
                join job in _dbContext.JobListings.AsNoTracking()
                    on application.JobId equals job.JobId
                select new
                {
                    Application = application,
                    Job = job
                };

            if (request.JobId.HasValue)
            {
                applications = applications.Where(
                    item => item.Application.JobId == request.JobId.Value);
            }

            if (request.StudentUserId.HasValue)
            {
                applications = applications.Where(
                    item => item.Application.StudentUserId == request.StudentUserId.Value);
            }

            var status = request.Status?.Trim();
            if (!string.IsNullOrEmpty(status))
            {
                applications = applications.Where(
                    item => item.Application.Status == status);
            }

            var search = request.Search?.Trim();
            if (!string.IsNullOrEmpty(search))
            {
                applications = applications.Where(
                    item => item.Job.JobTitle.Contains(search));
            }

            var totalCount = await applications.CountAsync(cancellationToken);
            var items = await applications
                .OrderByDescending(item => item.Application.AppliedAt)
                .ThenByDescending(item => item.Application.ApplicationId)
                .Skip((request.Page - 1) * request.PageSize)
                .Take(request.PageSize)
                .Select(item => new AdminApplicationResponse
                {
                    ApplicationId = item.Application.ApplicationId,
                    JobId = item.Job.JobId,
                    JobTitle = item.Job.JobTitle,
                    StudentUserId = item.Application.StudentUserId,
                    AppliedAt = item.Application.AppliedAt,
                    Status = item.Application.Status
                })
                .ToListAsync(cancellationToken);

            return new AdminPageResult<AdminApplicationResponse>
            {
                Items = items,
                TotalCount = totalCount
            };
        }

        public async Task<AdminApplicationResponse?> GetApplicationAsync(
            int applicationId,
            CancellationToken cancellationToken)
        {
            return await (
                from application in _dbContext.Applications.AsNoTracking()
                join job in _dbContext.JobListings.AsNoTracking()
                    on application.JobId equals job.JobId
                where application.ApplicationId == applicationId
                select new AdminApplicationResponse
                {
                    ApplicationId = application.ApplicationId,
                    JobId = job.JobId,
                    JobTitle = job.JobTitle,
                    StudentUserId = application.StudentUserId,
                    AppliedAt = application.AppliedAt,
                    Status = application.Status
                })
                .FirstOrDefaultAsync(cancellationToken);
        }

        private static AdminCompanyReviewResponse ToCompanyReviewResponse(Company company)
        {
            return new AdminCompanyReviewResponse
            {
                CompanyId = company.CompanyId,
                CompanyName = company.CompanyName,
                OfficialDomain = company.OfficialDomain,
                WebsiteUrl = company.WebsiteUrl,
                VerificationStatus = company.VerificationStatus
            };
        }

        private static AdminUserResponse ToAdminUserResponse(User user)
        {
            return new AdminUserResponse
            {
                UserId = user.UserId,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role,
                IsActive = user.IsActive,
                CreatedAt = user.CreatedAt
            };
        }

        private async Task<AdminJobPageResult> GetJobPageAsync(
            string? status,
            string? search,
            int page,
            int pageSize,
            bool suspiciousOnly,
            CancellationToken cancellationToken)
        {
            var query = _dbContext.JobListings
                .AsNoTracking()
                .Include(job => job.Company)
                .AsQueryable();

            if (status != null)
            {
                query = query.Where(job => job.JobStatus == status);
            }

            var searchTerm = search?.Trim();
            if (!string.IsNullOrEmpty(searchTerm))
            {
                query = query.Where(job =>
                    job.JobTitle.Contains(searchTerm) ||
                    job.Description.Contains(searchTerm) ||
                    (job.RecruiterEmail != null &&
                     job.RecruiterEmail.Contains(searchTerm)) ||
                    (job.Company != null &&
                     job.Company.CompanyName.Contains(searchTerm)));
            }

            if (suspiciousOnly)
            {
                query = query.Where(SuspiciousJobFilter);
            }

            var totalCount = await query.CountAsync(cancellationToken);
            var jobs = await query
                .OrderBy(job => job.JobId)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(cancellationToken);

            return new AdminJobPageResult
            {
                Jobs = jobs.Select(ToJobResponse).ToList(),
                TotalCount = totalCount
            };
        }

        private static AdminJobResponse ToJobResponse(JobListing job)
        {
            var suspiciousReasons = new List<string>();
            if (job.HasRegistrationFee)
            {
                suspiciousReasons.Add("RegistrationFee");
            }

            if (job.Salary > 100000)
            {
                suspiciousReasons.Add("HighSalary");
            }

            if (job.Company != null &&
                job.Company.VerificationStatus != "Verified")
            {
                suspiciousReasons.Add("CompanyNotVerified");
            }

            return new AdminJobResponse
            {
                JobId = job.JobId,
                UserId = job.UserId,
                CompanyId = job.CompanyId,
                JobTitle = job.JobTitle,
                Description = job.Description,
                Domain = job.Domain,
                Technologies = job.Technologies,
                Skills = job.Skills,
                Location = job.Location,
                ExperienceLevel = job.ExperienceLevel,
                RecruiterEmail = job.RecruiterEmail,
                ApplicationUrl = job.ApplicationUrl,
                Company = job.Company == null
                    ? null
                    : new AdminJobCompanyResponse
                    {
                        CompanyId = job.Company.CompanyId,
                        CompanyName = job.Company.CompanyName,
                        OfficialDomain = job.Company.OfficialDomain,
                        WebsiteUrl = job.Company.WebsiteUrl,
                        OwnerUserId = job.Company.OwnerUserId,
                        VerificationStatus = job.Company.VerificationStatus
                    },
                Salary = job.Salary,
                HasRegistrationFee = job.HasRegistrationFee,
                HasRegistrationFeeWarning = job.HasRegistrationFee,
                IsSuspicious = suspiciousReasons.Count != 0,
                SuspiciousReasons = suspiciousReasons,
                CreatedAt = job.CreatedAt,
                JobStatus = job.JobStatus
            };
        }
    }
}
