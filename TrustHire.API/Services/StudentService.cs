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
