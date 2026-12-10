using TrustHire.API.DTOs.Students;

namespace TrustHire.API.Interfaces
{
    public interface IStudentService
    {
        Task<StudentProfileResponse?> GetProfileAsync(
            int studentUserId,
            CancellationToken cancellationToken);

        Task<StudentProfileResponse?> UpdateProfileAsync(
            int studentUserId,
            UpdateStudentProfileRequest request,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<StudentJobResponse>> GetApprovedJobsAsync(
            CancellationToken cancellationToken);

        Task<StudentJobResponse?> GetApprovedJobByIdAsync(
            int jobId,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<StudentBookmarkResponse>> GetBookmarksAsync(
            int studentUserId,
            CancellationToken cancellationToken);

        Task<StudentBookmarkResponse?> AddBookmarkAsync(
            int studentUserId,
            int jobId,
            CancellationToken cancellationToken);

        Task RemoveBookmarkAsync(
            int studentUserId,
            int jobId,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<StudentApplicationResponse>> GetApplicationHistoryAsync(
            int studentUserId,
            CancellationToken cancellationToken);

        Task<StudentApplicationSubmissionResult> ApplyToJobAsync(
            int studentUserId,
            int jobId,
            CancellationToken cancellationToken);

        Task<StudentAnalysisResponse?> AnalyzeJobAsync(
            int studentUserId,
            AnalyzeJobRequest request,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<StudentAnalysisResponse>> GetAnalysesAsync(
            int studentUserId,
            CancellationToken cancellationToken);

        Task<StudentAnalysisResponse?> GetAnalysisByIdAsync(
            int studentUserId,
            int analysisId,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<StudentReportResponse>> GetReportsAsync(
            int studentUserId,
            CancellationToken cancellationToken);

        Task<(string? ErrorField, string? ErrorMessage, StudentReportResponse? Report)> CreateReportAsync(
            int studentUserId,
            CreateStudentReportRequest request,
            CancellationToken cancellationToken);
    }
}
