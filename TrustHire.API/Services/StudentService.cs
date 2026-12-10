using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using TrustHire.API.Data;
using TrustHire.API.DTOs.Students;
using TrustHire.API.Interfaces;
using TrustHire.API.Models;

namespace TrustHire.API.Services
{
    public class StudentService : IStudentService
    {
        private readonly TrustHireDbContext _dbContext;

        public StudentService(TrustHireDbContext dbContext)
        {
            _dbContext = dbContext;
        }

        public async Task<StudentProfileResponse?> GetProfileAsync(
            int studentUserId,
            CancellationToken cancellationToken)
        {
            var user = await _dbContext.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    existingUser =>
                        existingUser.UserId == studentUserId &&
                        existingUser.Role == "Student",
                    cancellationToken);

            return user == null ? null : ToProfileResponse(user);
        }

        public async Task<StudentProfileResponse?> UpdateProfileAsync(
            int studentUserId,
            UpdateStudentProfileRequest request,
            CancellationToken cancellationToken)
        {
            var user = await _dbContext.Users
                .FirstOrDefaultAsync(
                    existingUser =>
                        existingUser.UserId == studentUserId &&
                        existingUser.Role == "Student",
                    cancellationToken);

            if (user == null)
            {
                return null;
            }

            user.FullName = request.FullName.Trim();
            await _dbContext.SaveChangesAsync(cancellationToken);

            return ToProfileResponse(user);
        }

        public async Task<IReadOnlyList<StudentJobResponse>> GetApprovedJobsAsync(
            CancellationToken cancellationToken)
        {
            var jobs = await _dbContext.JobListings
                .AsNoTracking()
                .Include(job => job.Company)
                .Where(job => job.JobStatus == "Approved")
                .OrderByDescending(job => job.CreatedAt)
                .ToListAsync(cancellationToken);

            return jobs.Select(ToStudentJobResponse).ToList();
        }

        public async Task<StudentJobResponse?> GetApprovedJobByIdAsync(
            int jobId,
            CancellationToken cancellationToken)
        {
            var job = await _dbContext.JobListings
                .AsNoTracking()
                .Include(existingJob => existingJob.Company)
                .FirstOrDefaultAsync(
                    existingJob =>
                        existingJob.JobId == jobId &&
                        existingJob.JobStatus == "Approved",
                    cancellationToken);

            return job == null ? null : ToStudentJobResponse(job);
        }

        public async Task<IReadOnlyList<StudentBookmarkResponse>> GetBookmarksAsync(
            int studentUserId,
            CancellationToken cancellationToken)
        {
            var bookmarks = await (
                from bookmark in _dbContext.Bookmarks.AsNoTracking()
                join job in _dbContext.JobListings
                    .AsNoTracking()
                    .Include(existingJob => existingJob.Company)
                    on bookmark.JobId equals job.JobId
                where bookmark.StudentUserId == studentUserId &&
                      job.JobStatus == "Approved"
                orderby bookmark.SavedAt descending
                select new
                {
                    bookmark.SavedAt,
                    Job = job
                })
                .ToListAsync(cancellationToken);

            return bookmarks
                .Select(bookmark => new StudentBookmarkResponse
                {
                    SavedAt = bookmark.SavedAt,
                    Job = ToStudentJobResponse(bookmark.Job)
                })
                .ToList();
        }

        public async Task<StudentBookmarkResponse?> AddBookmarkAsync(
            int studentUserId,
            int jobId,
            CancellationToken cancellationToken)
        {
            var isStudent = await _dbContext.Users
                .AnyAsync(
                    user => user.UserId == studentUserId && user.Role == "Student",
                    cancellationToken);
            if (!isStudent)
            {
                return null;
            }

            var job = await _dbContext.JobListings
                .AsNoTracking()
                .Include(existingJob => existingJob.Company)
                .FirstOrDefaultAsync(
                    existingJob =>
                        existingJob.JobId == jobId &&
                        existingJob.JobStatus == "Approved",
                    cancellationToken);
            if (job == null)
            {
                return null;
            }

            var existingBookmark = await _dbContext.Bookmarks
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    bookmark =>
                        bookmark.StudentUserId == studentUserId &&
                        bookmark.JobId == jobId,
                    cancellationToken);
            if (existingBookmark != null)
            {
                return ToBookmarkResponse(existingBookmark.SavedAt, job);
            }

            var bookmarkToAdd = new JobBookmark
            {
                StudentUserId = studentUserId,
                JobId = jobId
            };
            _dbContext.Bookmarks.Add(bookmarkToAdd);

            try
            {
                await _dbContext.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException exception)
                when (exception.InnerException is SqlException { Number: 2601 or 2627 })
            {
                _dbContext.Entry(bookmarkToAdd).State = EntityState.Detached;
                var existingBookmarkAfterConflict = await _dbContext.Bookmarks
                    .AsNoTracking()
                    .FirstOrDefaultAsync(
                        existing =>
                            existing.StudentUserId == studentUserId &&
                            existing.JobId == jobId,
                        cancellationToken);

                if (existingBookmarkAfterConflict == null)
                {
                    throw;
                }

                return ToBookmarkResponse(existingBookmarkAfterConflict.SavedAt, job);
            }

            return ToBookmarkResponse(bookmarkToAdd.SavedAt, job);
        }

        public async Task RemoveBookmarkAsync(
            int studentUserId,
            int jobId,
            CancellationToken cancellationToken)
        {
            var bookmark = await _dbContext.Bookmarks
                .FirstOrDefaultAsync(
                    existing =>
                        existing.StudentUserId == studentUserId &&
                        existing.JobId == jobId,
                    cancellationToken);

            if (bookmark == null)
            {
                return;
            }

            _dbContext.Bookmarks.Remove(bookmark);
            await _dbContext.SaveChangesAsync(cancellationToken);
        }

        public async Task<IReadOnlyList<StudentApplicationResponse>> GetApplicationHistoryAsync(
            int studentUserId,
            CancellationToken cancellationToken)
        {
            var applications = await (
                from application in _dbContext.Applications.AsNoTracking()
                join job in _dbContext.JobListings
                    .AsNoTracking()
                    .Include(existingJob => existingJob.Company)
                    on application.JobId equals job.JobId
                where application.StudentUserId == studentUserId
                orderby application.AppliedAt descending
                select new
                {
                    Application = application,
                    Job = job
                })
                .ToListAsync(cancellationToken);

            return applications
                .Select(item => ToApplicationResponse(item.Application, item.Job))
                .ToList();
        }

        public async Task<StudentApplicationSubmissionResult> ApplyToJobAsync(
            int studentUserId,
            int jobId,
            CancellationToken cancellationToken)
        {
            var isStudent = await _dbContext.Users
                .AnyAsync(
                    user => user.UserId == studentUserId && user.Role == "Student",
                    cancellationToken);
            if (!isStudent)
            {
                return new StudentApplicationSubmissionResult
                {
                    Status = StudentApplicationSubmissionStatus.JobUnavailable
                };
            }

            var job = await _dbContext.JobListings
                .AsNoTracking()
                .Include(existingJob => existingJob.Company)
                .FirstOrDefaultAsync(
                    existingJob =>
                        existingJob.JobId == jobId &&
                        existingJob.JobStatus == "Approved",
                    cancellationToken);
            if (job == null)
            {
                return new StudentApplicationSubmissionResult
                {
                    Status = StudentApplicationSubmissionStatus.JobUnavailable
                };
            }

            var existingApplication = await _dbContext.Applications
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    application =>
                        application.StudentUserId == studentUserId &&
                        application.JobId == jobId,
                    cancellationToken);
            if (existingApplication != null)
            {
                return new StudentApplicationSubmissionResult
                {
                    Status = StudentApplicationSubmissionStatus.AlreadyApplied,
                    Application = ToApplicationResponse(existingApplication, job)
                };
            }

            var applicationToAdd = new JobApplication
            {
                StudentUserId = studentUserId,
                JobId = jobId
            };
            _dbContext.Applications.Add(applicationToAdd);

            try
            {
                await _dbContext.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException exception)
                when (exception.InnerException is SqlException { Number: 2601 or 2627 })
            {
                _dbContext.Entry(applicationToAdd).State = EntityState.Detached;
                var existingApplicationAfterConflict = await _dbContext.Applications
                    .AsNoTracking()
                    .FirstOrDefaultAsync(
                        existing =>
                            existing.StudentUserId == studentUserId &&
                            existing.JobId == jobId,
                        cancellationToken);

                if (existingApplicationAfterConflict == null)
                {
                    throw;
                }

                return new StudentApplicationSubmissionResult
                {
                    Status = StudentApplicationSubmissionStatus.AlreadyApplied,
                    Application = ToApplicationResponse(
                        existingApplicationAfterConflict,
                        job)
                };
            }

            return new StudentApplicationSubmissionResult
            {
                Status = StudentApplicationSubmissionStatus.Created,
                Application = ToApplicationResponse(applicationToAdd, job)
            };
        }

        public async Task<StudentAnalysisResponse?> AnalyzeJobAsync(
            int studentUserId,
            AnalyzeJobRequest request,
            CancellationToken cancellationToken)
        {
            JobListing? linkedJob = null;
            if (request.JobId.HasValue)
            {
                linkedJob = await _dbContext.JobListings
                    .AsNoTracking()
                    .Include(j => j.Company)
                    .FirstOrDefaultAsync(
                        j => j.JobId == request.JobId.Value && j.JobStatus == "Approved",
                        cancellationToken);
                if (linkedJob == null)
                {
                    return null;
                }
            }

            var jobTitle = linkedJob != null
                ? linkedJob.JobTitle
                : TrimMax(request.JobTitle, 150) ?? "Submitted Opportunity";
            var companyName = linkedJob != null
                ? linkedJob.Company?.CompanyName
                : TrimMax(request.CompanyName, 150);
            var recruiterEmail = linkedJob != null
                ? linkedJob.RecruiterEmail
                : TrimMax(request.RecruiterEmail, 150);
            var applicationUrl = linkedJob != null
                ? linkedJob.ApplicationUrl
                : TrimMax(request.ApplicationUrl, 2048);
            var description = linkedJob != null
                ? linkedJob.Description
                : TrimMax(request.Description, 8000) ?? string.Empty;
            var salary = linkedJob != null ? linkedJob.Salary : request.Salary;
            var hasRegistrationFee = linkedJob != null
                ? linkedJob.HasRegistrationFee
                : request.HasRegistrationFee;
            var verificationStatus = linkedJob?.Company?.VerificationStatus;

            var evaluation = RiskEngine.AnalyzeJobSubmission(
                jobTitle,
                companyName,
                recruiterEmail,
                applicationUrl,
                description,
                salary,
                hasRegistrationFee,
                verificationStatus);

            await using var transaction = await _dbContext.Database.BeginTransactionAsync(cancellationToken);

            var analysis = new AnalysisResult
            {
                JobId = linkedJob?.JobId,
                StudentUserId = studentUserId,
                JobTitle = jobTitle,
                CompanyName = companyName,
                RecruiterEmail = recruiterEmail,
                ApplicationUrl = applicationUrl,
                SubmittedDescription = description,
                RiskScore = evaluation.RiskScore,
                RiskLevel = evaluation.RiskLevel,
                RiskCategory = evaluation.RiskCategory,
                Recommendations = JsonSerializer.Serialize(evaluation.Recommendations)
            };

            _dbContext.AnalysisResults.Add(analysis);
            await _dbContext.SaveChangesAsync(cancellationToken);

            var findingEntities = new List<RiskFinding>();
            foreach (var f in evaluation.Findings)
            {
                var entity = new RiskFinding
                {
                    AnalysisId = analysis.AnalysisId,
                    RuleName = f.RuleName,
                    Points = f.Points,
                    Explanation = f.Explanation.Length > 500 ? f.Explanation[..500] : f.Explanation
                };
                _dbContext.RiskFindings.Add(entity);
                findingEntities.Add(entity);
            }

            if (findingEntities.Count > 0)
            {
                await _dbContext.SaveChangesAsync(cancellationToken);
            }

            await transaction.CommitAsync(cancellationToken);

            return ToAnalysisResponse(
                analysis,
                findingEntities,
                evaluation.TrustSignals,
                evaluation.Recommendations,
                linkedJob);
        }

        public async Task<IReadOnlyList<StudentAnalysisResponse>> GetAnalysesAsync(
            int studentUserId,
            CancellationToken cancellationToken)
        {
            var rows = await _dbContext.AnalysisResults
                .AsNoTracking()
                .Where(a => a.StudentUserId == studentUserId)
                .OrderByDescending(a => a.AnalyzedAt)
                .ThenByDescending(a => a.AnalysisId)
                .Take(50)
                .ToListAsync(cancellationToken);

            if (rows.Count == 0)
            {
                return Array.Empty<StudentAnalysisResponse>();
            }

            var analysisIds = rows.Select(r => r.AnalysisId).ToList();
            var findings = await _dbContext.RiskFindings
                .AsNoTracking()
                .Where(f => analysisIds.Contains(f.AnalysisId))
                .OrderByDescending(f => f.Points)
                .ThenBy(f => f.FindingId)
                .ToListAsync(cancellationToken);

            var linkedJobIds = rows.Where(r => r.JobId.HasValue).Select(r => r.JobId!.Value).Distinct().ToList();
            var linkedJobs = linkedJobIds.Count == 0
                ? new Dictionary<int, JobListing>()
                : await _dbContext.JobListings
                    .AsNoTracking()
                    .Include(j => j.Company)
                    .Where(j => linkedJobIds.Contains(j.JobId))
                    .ToDictionaryAsync(j => j.JobId, cancellationToken);

            var findingsByAnalysis = findings
                .GroupBy(f => f.AnalysisId)
                .ToDictionary(g => g.Key, g => (IReadOnlyList<RiskFinding>)g.ToList());

            return rows.Select(row =>
            {
                findingsByAnalysis.TryGetValue(row.AnalysisId, out var rowFindings);
                JobListing? linkedJob = null;
                if (row.JobId.HasValue) linkedJobs.TryGetValue(row.JobId.Value, out linkedJob);
                return ToAnalysisResponse(
                    row,
                    rowFindings ?? Array.Empty<RiskFinding>(),
                    Array.Empty<string>(),
                    ParseRecommendations(row.Recommendations),
                    linkedJob);
            }).ToList();
        }

        public async Task<StudentAnalysisResponse?> GetAnalysisByIdAsync(
            int studentUserId,
            int analysisId,
            CancellationToken cancellationToken)
        {
            var row = await _dbContext.AnalysisResults
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    a => a.AnalysisId == analysisId && a.StudentUserId == studentUserId,
                    cancellationToken);

            if (row == null) return null;

            var findings = await _dbContext.RiskFindings
                .AsNoTracking()
                .Where(f => f.AnalysisId == analysisId)
                .OrderByDescending(f => f.Points)
                .ThenBy(f => f.FindingId)
                .ToListAsync(cancellationToken);

            JobListing? linkedJob = null;
            if (row.JobId.HasValue)
            {
                linkedJob = await _dbContext.JobListings
                    .AsNoTracking()
                    .Include(j => j.Company)
                    .FirstOrDefaultAsync(j => j.JobId == row.JobId.Value, cancellationToken);
            }

            return ToAnalysisResponse(
                row,
                findings,
                Array.Empty<string>(),
                ParseRecommendations(row.Recommendations),
                linkedJob);
        }

        public async Task<IReadOnlyList<StudentReportResponse>> GetReportsAsync(
            int studentUserId,
            CancellationToken cancellationToken)
        {
            var reports = await _dbContext.Reports
                .AsNoTracking()
                .Where(r => r.UserId == studentUserId)
                .OrderByDescending(r => r.CreatedAt)
                .ThenByDescending(r => r.ReportId)
                .ToListAsync(cancellationToken);

            var jobIds = reports.Where(r => r.JobId.HasValue).Select(r => r.JobId!.Value).Distinct().ToList();
            var jobs = jobIds.Count == 0
                ? new Dictionary<int, JobListing>()
                : await _dbContext.JobListings
                    .AsNoTracking()
                    .Include(j => j.Company)
                    .Where(j => jobIds.Contains(j.JobId))
                    .ToDictionaryAsync(j => j.JobId, cancellationToken);

            return reports.Select(r =>
            {
                JobListing? job = null;
                if (r.JobId.HasValue) jobs.TryGetValue(r.JobId.Value, out job);
                return ToReportResponse(r, job);
            }).ToList();
        }

        public async Task<(string? ErrorField, string? ErrorMessage, StudentReportResponse? Report)> CreateReportAsync(
            int studentUserId,
            CreateStudentReportRequest request,
            CancellationToken cancellationToken)
        {
            JobListing? linkedJob = null;
            if (request.JobId.HasValue)
            {
                if (request.JobId.Value < 1)
                {
                    return ("jobId", "Enter a valid Job ID.", null);
                }

                linkedJob = await _dbContext.JobListings
                    .AsNoTracking()
                    .Include(j => j.Company)
                    .FirstOrDefaultAsync(j => j.JobId == request.JobId.Value, cancellationToken);

                if (linkedJob == null)
                {
                    return ("notFound", "Job listing not found.", null);
                }
            }

            var reason = TrimMax(request.Reason, 150) ?? string.Empty;
            var description = TrimMax(request.Description, 2000);
            var supportingEvidence = TrimMax(request.SupportingEvidence, 3000);
            var jobTitle = linkedJob != null ? linkedJob.JobTitle : TrimMax(request.JobTitle, 150);
            var companyName = linkedJob != null ? linkedJob.Company?.CompanyName : TrimMax(request.CompanyName, 150);
            var recruiterEmail = linkedJob != null ? linkedJob.RecruiterEmail : TrimMax(request.RecruiterEmail, 150);
            var applicationUrl = linkedJob != null ? linkedJob.ApplicationUrl : TrimMax(request.ApplicationUrl, 2048);

            if (linkedJob == null &&
                string.IsNullOrEmpty(companyName) &&
                string.IsNullOrEmpty(recruiterEmail) &&
                string.IsNullOrEmpty(applicationUrl) &&
                string.IsNullOrEmpty(jobTitle))
            {
                return ("companyName", "Provide the job listing ID, company name, recruiter email, or application link.", null);
            }

            if (string.IsNullOrEmpty(description) && string.IsNullOrEmpty(supportingEvidence))
            {
                return ("supportingEvidence", "Provide details or supporting information about what made this listing suspicious.", null);
            }

            int? validAnalysisId = null;
            if (request.AnalysisId.HasValue && request.AnalysisId.Value > 0)
            {
                var ownsAnalysis = await _dbContext.AnalysisResults.AnyAsync(
                    a => a.AnalysisId == request.AnalysisId.Value && a.StudentUserId == studentUserId,
                    cancellationToken);
                if (ownsAnalysis) validAnalysisId = request.AnalysisId.Value;
            }

            var entity = new Report
            {
                JobId = linkedJob?.JobId,
                UserId = studentUserId,
                AnalysisId = validAnalysisId,
                JobTitle = jobTitle,
                CompanyName = companyName,
                RecruiterEmail = recruiterEmail,
                ApplicationUrl = applicationUrl,
                Reason = reason,
                Description = description ?? supportingEvidence,
                SupportingEvidence = supportingEvidence,
                Status = "Pending"
            };

            _dbContext.Reports.Add(entity);
            await _dbContext.SaveChangesAsync(cancellationToken);

            return (null, null, ToReportResponse(entity, linkedJob));
        }

        private static string? TrimMax(string? value, int maxLen)
        {
            if (string.IsNullOrWhiteSpace(value)) return null;
            var trimmed = value.Trim();
            return trimmed.Length > maxLen ? trimmed[..maxLen] : trimmed;
        }

        private static IReadOnlyList<string> ParseRecommendations(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return Array.Empty<string>();
            try
            {
                var parsed = JsonSerializer.Deserialize<List<string>>(raw);
                return parsed ?? (IReadOnlyList<string>)Array.Empty<string>();
            }
            catch
            {
                return Array.Empty<string>();
            }
        }

        private static StudentAnalysisResponse ToAnalysisResponse(
            AnalysisResult row,
            IReadOnlyList<RiskFinding> findings,
            IReadOnlyList<string> trustSignals,
            IReadOnlyList<string> recommendations,
            JobListing? linkedJob)
        {
            var category = !string.IsNullOrEmpty(row.RiskCategory)
                ? row.RiskCategory
                : row.RiskLevel switch
                {
                    "High" => "High Risk — Suspicious",
                    "Medium" => "Medium Risk — Needs Caution",
                    _ => "Low Risk — Appears Trustworthy"
                };

            return new StudentAnalysisResponse
            {
                AnalysisId = row.AnalysisId,
                JobId = row.JobId,
                JobTitle = row.JobTitle ?? linkedJob?.JobTitle,
                CompanyName = row.CompanyName ?? linkedJob?.Company?.CompanyName,
                RecruiterEmail = row.RecruiterEmail ?? linkedJob?.RecruiterEmail,
                ApplicationUrl = row.ApplicationUrl ?? linkedJob?.ApplicationUrl,
                Description = row.SubmittedDescription ?? linkedJob?.Description,
                RiskScore = row.RiskScore,
                RiskLevel = row.RiskLevel,
                RiskCategory = category,
                Findings = findings.Select(f => new StudentRiskFindingResponse
                {
                    FindingId = f.FindingId,
                    RuleName = f.RuleName,
                    Points = f.Points,
                    Explanation = f.Explanation
                }).ToList(),
                TrustSignals = trustSignals,
                Recommendations = recommendations,
                AnalyzedAt = row.AnalyzedAt
            };
        }

        private static StudentReportResponse ToReportResponse(Report report, JobListing? linkedJob)
        {
            return new StudentReportResponse
            {
                ReportId = report.ReportId,
                JobId = report.JobId,
                AnalysisId = report.AnalysisId,
                JobTitle = report.JobTitle ?? linkedJob?.JobTitle,
                CompanyName = report.CompanyName ?? linkedJob?.Company?.CompanyName,
                RecruiterEmail = report.RecruiterEmail ?? linkedJob?.RecruiterEmail,
                ApplicationUrl = report.ApplicationUrl ?? linkedJob?.ApplicationUrl,
                Reason = report.Reason,
                Description = report.Description,
                SupportingEvidence = report.SupportingEvidence,
                Status = report.Status,
                CreatedAt = report.CreatedAt
            };
        }

        private static StudentProfileResponse ToProfileResponse(User user)
        {
            return new StudentProfileResponse
            {
                UserId = user.UserId,
                FullName = user.FullName,
                Email = user.Email,
                CreatedAt = user.CreatedAt
            };
        }

        private static StudentJobResponse ToStudentJobResponse(JobListing job)
        {
            return new StudentJobResponse
            {
                JobId = job.JobId,
                CompanyId = job.CompanyId,
                CompanyName = job.Company?.CompanyName,
                CompanyVerificationStatus = job.Company?.VerificationStatus,
                JobTitle = job.JobTitle,
                Description = job.Description,
                Domain = job.Domain,
                Technologies = job.Technologies,
                Skills = job.Skills,
                Location = job.Location,
                ExperienceLevel = job.ExperienceLevel,
                RecruiterEmail = job.RecruiterEmail,
                ApplicationUrl = job.ApplicationUrl,
                Salary = job.Salary,
                HasRegistrationFee = job.HasRegistrationFee,
                CreatedAt = job.CreatedAt,
                JobStatus = job.JobStatus
            };
        }

        private static StudentBookmarkResponse ToBookmarkResponse(
            DateTime savedAt,
            JobListing job)
        {
            return new StudentBookmarkResponse
            {
                SavedAt = savedAt,
                Job = ToStudentJobResponse(job)
            };
        }

        private static StudentApplicationResponse ToApplicationResponse(
            JobApplication application,
            JobListing job)
        {
            return new StudentApplicationResponse
            {
                ApplicationId = application.ApplicationId,
                AppliedAt = application.AppliedAt,
                Status = application.Status,
                Job = ToStudentJobResponse(job)
            };
        }
    }
}
