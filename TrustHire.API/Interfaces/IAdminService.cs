using TrustHire.API.DTOs.Admin;

namespace TrustHire.API.Interfaces
{
    public interface IAdminService
    {
        Task<AdminDashboardResponse> GetDashboardAsync(
            CancellationToken cancellationToken);

        Task<AdminJobPageResult> GetJobsAsync(
            string? status,
            string? search,
            int page,
            int pageSize,
            CancellationToken cancellationToken);

        Task<AdminJobPageResult> GetSuspiciousJobsAsync(
            string? status,
            string? search,
            int page,
            int pageSize,
            CancellationToken cancellationToken);

        Task<AdminJobResponse?> GetJobAsync(
            int jobId,
            CancellationToken cancellationToken);

        Task<AdminJobReviewResult> ReviewJobAsync(
            int jobId,
            AdminJobReviewAction action,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<AdminCompanyReviewResponse>> GetCompaniesAsync(
            string? status,
            CancellationToken cancellationToken);

        Task<AdminCompanyReviewResponse?> GetCompanyAsync(
            int companyId,
            CancellationToken cancellationToken);

        Task<AdminCompanyReviewResult> ReviewCompanyAsync(
            int companyId,
            AdminCompanyReviewAction action,
            CancellationToken cancellationToken);

        Task<AdminPageResult<AdminUserResponse>> GetUsersAsync(
            AdminUserListRequest request,
            CancellationToken cancellationToken);

        Task<AdminUserResponse?> GetUserAsync(
            int userId,
            CancellationToken cancellationToken);

        Task<AdminUserStatusChangeResult> SetUserActiveStatusAsync(
            int userId,
            bool isActive,
            int adminUserId,
            CancellationToken cancellationToken);

        Task<AdminPageResult<AdminReportResponse>> GetReportsAsync(
            AdminReportListRequest request,
            CancellationToken cancellationToken);

        Task<AdminReportResponse?> GetReportAsync(
            int reportId,
            CancellationToken cancellationToken);

        Task<AdminPageResult<AdminAnalysisResultResponse>> GetAnalysisResultsAsync(
            AdminAnalysisResultListRequest request,
            CancellationToken cancellationToken);

        Task<AdminAnalysisResultResponse?> GetAnalysisResultAsync(
            int analysisId,
            CancellationToken cancellationToken);

        Task<AdminPageResult<AdminRiskFindingResponse>> GetRiskFindingsAsync(
            AdminRiskFindingListRequest request,
            CancellationToken cancellationToken);

        Task<AdminRiskFindingResponse?> GetRiskFindingAsync(
            int findingId,
            CancellationToken cancellationToken);

        Task<AdminPageResult<AdminApplicationResponse>> GetApplicationsAsync(
            AdminApplicationListRequest request,
            CancellationToken cancellationToken);

        Task<AdminApplicationResponse?> GetApplicationAsync(
            int applicationId,
            CancellationToken cancellationToken);
    }
}
