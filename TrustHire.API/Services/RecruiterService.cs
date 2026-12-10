using Microsoft.EntityFrameworkCore;
using TrustHire.API.Data;
using TrustHire.API.DTOs.Companies;
using TrustHire.API.DTOs.Recruiters;
using TrustHire.API.Interfaces;
using TrustHire.API.Models;

namespace TrustHire.API.Services
{
    public class RecruiterService : IRecruiterService
    {
        private readonly TrustHireDbContext _dbContext;

        public RecruiterService(TrustHireDbContext dbContext)
        {
            _dbContext = dbContext;
        }

        public async Task<RecruiterProfileResponse?> GetProfileAsync(
            int recruiterUserId,
            CancellationToken cancellationToken)
        {
            var user = await _dbContext.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    existingUser =>
                        existingUser.UserId == recruiterUserId &&
                        existingUser.Role == "Recruiter",
                    cancellationToken);

            return user == null ? null : ToProfileResponse(user);
        }

        public async Task<RecruiterProfileResponse?> UpdateProfileAsync(
            int recruiterUserId,
            UpdateRecruiterProfileRequest request,
            CancellationToken cancellationToken)
        {
            var user = await _dbContext.Users
                .FirstOrDefaultAsync(
                    existingUser =>
                        existingUser.UserId == recruiterUserId &&
                        existingUser.Role == "Recruiter",
                    cancellationToken);

            if (user == null)
            {
                return null;
            }

            user.FullName = request.FullName.Trim();
            await _dbContext.SaveChangesAsync(cancellationToken);

            return ToProfileResponse(user);
        }

        public async Task<IReadOnlyList<RecruiterCompanyResponse>> GetCompaniesAsync(
            int recruiterUserId,
            CancellationToken cancellationToken)
        {
            var companies = await _dbContext.Companies
                .AsNoTracking()
                .Where(company => company.OwnerUserId == recruiterUserId)
                .OrderBy(company => company.CompanyName)
                .ToListAsync(cancellationToken);

            return companies.Select(ToCompanyResponse).ToList();
        }

        public async Task<RecruiterCompanyResponse?> GetCompanyAsync(
            int recruiterUserId,
            int companyId,
            CancellationToken cancellationToken)
        {
            var company = await _dbContext.Companies
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    existingCompany =>
                        existingCompany.CompanyId == companyId &&
                        existingCompany.OwnerUserId == recruiterUserId,
                    cancellationToken);

            return company == null ? null : ToCompanyResponse(company);
        }

        public async Task<RecruiterCompanyResponse> CreateCompanyAsync(
            int recruiterUserId,
            CompanyCreateRequest request,
            CancellationToken cancellationToken)
        {
            var company = new Company
            {
                CompanyName = request.CompanyName.Trim(),
                OfficialDomain = request.OfficialDomain?.Trim(),
                WebsiteUrl = request.WebsiteUrl?.Trim(),
                OwnerUserId = recruiterUserId,
                VerificationStatus = "Pending"
            };

            _dbContext.Companies.Add(company);
            await _dbContext.SaveChangesAsync(cancellationToken);

            return ToCompanyResponse(company);
        }

        public async Task<RecruiterCompanyResponse?> UpdateCompanyAsync(
            int recruiterUserId,
            int companyId,
            CompanyUpdateRequest request,
            CancellationToken cancellationToken)
        {
            var company = await _dbContext.Companies
                .FirstOrDefaultAsync(
                    existingCompany =>
                        existingCompany.CompanyId == companyId &&
                        existingCompany.OwnerUserId == recruiterUserId,
                    cancellationToken);

            if (company == null)
            {
                return null;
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

                await _dbContext.SaveChangesAsync(cancellationToken);
            }

            return ToCompanyResponse(company);
        }

        public async Task<RecruiterCompanyVerificationResponse?> GetCompanyVerificationStatusAsync(
            int recruiterUserId,
            int companyId,
            CancellationToken cancellationToken)
        {
            var company = await _dbContext.Companies
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    existingCompany =>
                        existingCompany.CompanyId == companyId &&
                        existingCompany.OwnerUserId == recruiterUserId,
                    cancellationToken);

            return company == null ? null : ToVerificationResponse(company);
        }

        public async Task<RecruiterCompanyVerificationResponse?> SubmitCompanyForVerificationAsync(
            int recruiterUserId,
            int companyId,
            CancellationToken cancellationToken)
        {
            var company = await _dbContext.Companies
                .FirstOrDefaultAsync(
                    existingCompany =>
                        existingCompany.CompanyId == companyId &&
                        existingCompany.OwnerUserId == recruiterUserId,
                    cancellationToken);

            if (company == null)
            {
                return null;
            }

            if (company.VerificationStatus != "Verified" &&
                company.VerificationStatus != "Pending")
            {
                company.VerificationStatus = "Pending";
                await _dbContext.SaveChangesAsync(cancellationToken);
            }

            return ToVerificationResponse(company);
        }

        public async Task<IReadOnlyList<RecruiterJobResponse>> GetJobsAsync(
            int recruiterUserId,
            CancellationToken cancellationToken)
        {
            var jobs = await _dbContext.JobListings
                .AsNoTracking()
                .Include(job => job.Company)
                .Where(job => job.RecruiterUserId == recruiterUserId)
                .OrderByDescending(job => job.CreatedAt)
                .ToListAsync(cancellationToken);

            return jobs.Select(ToJobResponse).ToList();
        }

        public async Task<RecruiterJobResponse?> GetJobAsync(
            int recruiterUserId,
            int jobId,
            CancellationToken cancellationToken)
        {
            var job = await _dbContext.JobListings
                .AsNoTracking()
                .Include(existingJob => existingJob.Company)
                .FirstOrDefaultAsync(
                    existingJob =>
                        existingJob.JobId == jobId &&
                        existingJob.RecruiterUserId == recruiterUserId,
                    cancellationToken);

            return job == null ? null : ToJobResponse(job);
        }

        public async Task<RecruiterJobResponse?> CreateJobAsync(
            int recruiterUserId,
            RecruiterJobRequest request,
            CancellationToken cancellationToken)
        {
            var recruiterEmail = await GetRecruiterEmailAsync(
                recruiterUserId,
                cancellationToken);
            if (recruiterEmail == null)
            {
                return null;
            }

            var company = await _dbContext.Companies
                .FirstOrDefaultAsync(
                    existingCompany =>
                        existingCompany.CompanyId == request.CompanyId &&
                        existingCompany.OwnerUserId == recruiterUserId,
                    cancellationToken);
            if (company == null)
            {
                return null;
            }

            var effectiveEmail = string.IsNullOrWhiteSpace(request.RecruiterEmail)
                ? recruiterEmail
                : request.RecruiterEmail.Trim();

            var job = new JobListing
            {
                UserId = null,
                RecruiterUserId = recruiterUserId,
                CompanyId = company.CompanyId,
                Company = company,
                JobTitle = request.JobTitle.Trim(),
                Description = request.Description.Trim(),
                Domain = string.IsNullOrWhiteSpace(request.Domain) ? null : request.Domain.Trim(),
                Technologies = string.IsNullOrWhiteSpace(request.Technologies) ? null : request.Technologies.Trim(),
                Skills = string.IsNullOrWhiteSpace(request.Skills) ? null : request.Skills.Trim(),
                Location = string.IsNullOrWhiteSpace(request.Location) ? null : request.Location.Trim(),
                ExperienceLevel = string.IsNullOrWhiteSpace(request.ExperienceLevel) ? null : request.ExperienceLevel.Trim(),
                RecruiterEmail = effectiveEmail,
                ApplicationUrl = request.ApplicationUrl?.Trim(),
                Salary = request.Salary,
                HasRegistrationFee = request.HasRegistrationFee,
                JobStatus = "Pending"
            };

            _dbContext.JobListings.Add(job);
            await _dbContext.SaveChangesAsync(cancellationToken);

            return ToJobResponse(job);
        }

        public async Task<RecruiterJobResponse?> UpdateJobAsync(
            int recruiterUserId,
            int jobId,
            RecruiterJobRequest request,
            CancellationToken cancellationToken)
        {
            var job = await _dbContext.JobListings
                .Include(existingJob => existingJob.Company)
                .FirstOrDefaultAsync(
                    existingJob =>
                        existingJob.JobId == jobId &&
                        existingJob.RecruiterUserId == recruiterUserId,
                    cancellationToken);
            if (job == null)
            {
                return null;
            }

            var recruiterEmail = await GetRecruiterEmailAsync(
                recruiterUserId,
                cancellationToken);
            if (recruiterEmail == null)
            {
                return null;
            }

            var company = await _dbContext.Companies
                .FirstOrDefaultAsync(
                    existingCompany =>
                        existingCompany.CompanyId == request.CompanyId &&
                        existingCompany.OwnerUserId == recruiterUserId,
                    cancellationToken);
            if (company == null)
            {
                return null;
            }

            var jobTitle = request.JobTitle.Trim();
            var description = request.Description.Trim();
            var domain = string.IsNullOrWhiteSpace(request.Domain) ? null : request.Domain.Trim();
            var technologies = string.IsNullOrWhiteSpace(request.Technologies) ? null : request.Technologies.Trim();
            var skills = string.IsNullOrWhiteSpace(request.Skills) ? null : request.Skills.Trim();
            var location = string.IsNullOrWhiteSpace(request.Location) ? null : request.Location.Trim();
            var experienceLevel = string.IsNullOrWhiteSpace(request.ExperienceLevel) ? null : request.ExperienceLevel.Trim();
            var effectiveEmail = string.IsNullOrWhiteSpace(request.RecruiterEmail)
                ? recruiterEmail
                : request.RecruiterEmail.Trim();
            var applicationUrl = request.ApplicationUrl?.Trim();
            var detailsChanged =
                job.CompanyId != company.CompanyId ||
                job.JobTitle != jobTitle ||
                job.Description != description ||
                job.Domain != domain ||
                job.Technologies != technologies ||
                job.Skills != skills ||
                job.Location != location ||
                job.ExperienceLevel != experienceLevel ||
                job.RecruiterEmail != effectiveEmail ||
                job.ApplicationUrl != applicationUrl ||
                job.Salary != request.Salary ||
                job.HasRegistrationFee != request.HasRegistrationFee;

            if (detailsChanged)
            {
                job.CompanyId = company.CompanyId;
                job.Company = company;
                job.JobTitle = jobTitle;
                job.Description = description;
                job.Domain = domain;
                job.Technologies = technologies;
                job.Skills = skills;
                job.Location = location;
                job.ExperienceLevel = experienceLevel;
                job.RecruiterEmail = effectiveEmail;
                job.ApplicationUrl = applicationUrl;
                job.Salary = request.Salary;
                job.HasRegistrationFee = request.HasRegistrationFee;
                job.JobStatus = "Pending";

                await _dbContext.SaveChangesAsync(cancellationToken);
            }

            return ToJobResponse(job);
        }

        public async Task<bool> WithdrawJobAsync(
            int recruiterUserId,
            int jobId,
            CancellationToken cancellationToken)
        {
            var job = await _dbContext.JobListings
                .FirstOrDefaultAsync(
                    existingJob =>
                        existingJob.JobId == jobId &&
                        existingJob.RecruiterUserId == recruiterUserId,
                    cancellationToken);
            if (job == null)
            {
                return false;
            }

            if (job.JobStatus != "Withdrawn")
            {
                job.JobStatus = "Withdrawn";
                await _dbContext.SaveChangesAsync(cancellationToken);
            }

            return true;
        }

        public async Task<IReadOnlyList<RecruiterApplicantResponse>?> GetJobApplicationsAsync(
            int recruiterUserId,
            int jobId,
            CancellationToken cancellationToken)
        {
            var ownsJob = await _dbContext.JobListings
                .AnyAsync(
                    job =>
                        job.JobId == jobId &&
                        job.RecruiterUserId == recruiterUserId,
                    cancellationToken);
            if (!ownsJob)
            {
                return null;
            }

            return await (
                from application in _dbContext.Applications.AsNoTracking()
                join job in _dbContext.JobListings.AsNoTracking()
                    on application.JobId equals job.JobId
                join student in _dbContext.Users.AsNoTracking()
                    on application.StudentUserId equals student.UserId
                where job.JobId == jobId &&
                      job.RecruiterUserId == recruiterUserId &&
                      student.Role == "Student"
                orderby application.AppliedAt
                select new RecruiterApplicantResponse
                {
                    ApplicationId = application.ApplicationId,
                    JobId = job.JobId,
                    JobTitle = job.JobTitle,
                    StudentFullName = student.FullName,
                    StudentEmail = student.Email,
                    AppliedAt = application.AppliedAt,
                    Status = application.Status
                })
                .ToListAsync(cancellationToken);
        }

        public async Task<RecruiterApplicantResponse?> GetApplicationAsync(
            int recruiterUserId,
            int applicationId,
            CancellationToken cancellationToken)
        {
            return await (
                from application in _dbContext.Applications.AsNoTracking()
                join job in _dbContext.JobListings.AsNoTracking()
                    on application.JobId equals job.JobId
                join student in _dbContext.Users.AsNoTracking()
                    on application.StudentUserId equals student.UserId
                where application.ApplicationId == applicationId &&
                      job.RecruiterUserId == recruiterUserId &&
                      student.Role == "Student"
                select new RecruiterApplicantResponse
                {
                    ApplicationId = application.ApplicationId,
                    JobId = job.JobId,
                    JobTitle = job.JobTitle,
                    StudentFullName = student.FullName,
                    StudentEmail = student.Email,
                    AppliedAt = application.AppliedAt,
                    Status = application.Status
                })
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<RecruiterApplicationStatusUpdateResult> UpdateApplicationStatusAsync(
            int recruiterUserId,
            int applicationId,
            RecruiterApplicationStatusRequest request,
            CancellationToken cancellationToken)
        {
            var requestedStatus = request.Status.Trim();
            var application = await (
                from existingApplication in _dbContext.Applications
                join job in _dbContext.JobListings
                    on existingApplication.JobId equals job.JobId
                where existingApplication.ApplicationId == applicationId &&
                      job.RecruiterUserId == recruiterUserId
                select existingApplication)
                .FirstOrDefaultAsync(cancellationToken);

            if (application == null)
            {
                return new RecruiterApplicationStatusUpdateResult
                {
                    Outcome = RecruiterApplicationStatusUpdateOutcome.NotFound
                };
            }

            if (!IsSupportedApplicationStatus(requestedStatus))
            {
                return new RecruiterApplicationStatusUpdateResult
                {
                    Outcome = RecruiterApplicationStatusUpdateOutcome.InvalidStatus
                };
            }

            if (!CanTransitionApplicationStatus(application.Status, requestedStatus))
            {
                return new RecruiterApplicationStatusUpdateResult
                {
                    Outcome = RecruiterApplicationStatusUpdateOutcome.InvalidTransition
                };
            }

            if (application.Status != requestedStatus)
            {
                application.Status = requestedStatus;
                await _dbContext.SaveChangesAsync(cancellationToken);
            }

            return new RecruiterApplicationStatusUpdateResult
            {
                Outcome = RecruiterApplicationStatusUpdateOutcome.Updated,
                Application = await GetApplicationAsync(
                    recruiterUserId,
                    applicationId,
                    cancellationToken)
            };
        }

        private async Task<string?> GetRecruiterEmailAsync(
            int recruiterUserId,
            CancellationToken cancellationToken)
        {
            return await _dbContext.Users
                .AsNoTracking()
                .Where(user =>
                    user.UserId == recruiterUserId &&
                    user.Role == "Recruiter")
                .Select(user => user.Email)
                .FirstOrDefaultAsync(cancellationToken);
        }

        private static bool IsSupportedApplicationStatus(string status)
        {
            return status is "Submitted" or "Reviewing" or "Shortlisted" or "Accepted" or "Rejected";
        }

        private static bool CanTransitionApplicationStatus(
            string currentStatus,
            string requestedStatus)
        {
            if (currentStatus == requestedStatus)
            {
                return true;
            }

            return currentStatus switch
            {
                "Submitted" => requestedStatus is "Reviewing" or "Rejected",
                "Reviewing" => requestedStatus is "Shortlisted" or "Rejected",
                "Shortlisted" => requestedStatus is "Accepted" or "Rejected",
                _ => false
            };
        }

        private static RecruiterProfileResponse ToProfileResponse(User user)
        {
            return new RecruiterProfileResponse
            {
                UserId = user.UserId,
                FullName = user.FullName,
                Email = user.Email,
                CreatedAt = user.CreatedAt
            };
        }

        private static RecruiterCompanyResponse ToCompanyResponse(Company company)
        {
            return new RecruiterCompanyResponse
            {
                CompanyId = company.CompanyId,
                CompanyName = company.CompanyName,
                OfficialDomain = company.OfficialDomain,
                WebsiteUrl = company.WebsiteUrl,
                VerificationStatus = company.VerificationStatus
            };
        }

        private static RecruiterCompanyVerificationResponse ToVerificationResponse(
            Company company)
        {
            return new RecruiterCompanyVerificationResponse
            {
                CompanyId = company.CompanyId,
                CompanyName = company.CompanyName,
                VerificationStatus = company.VerificationStatus
            };
        }

        private static RecruiterJobResponse ToJobResponse(JobListing job)
        {
            return new RecruiterJobResponse
            {
                JobId = job.JobId,
                CompanyId = job.CompanyId!.Value,
                CompanyName = job.Company?.CompanyName ?? string.Empty,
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
    }
}
