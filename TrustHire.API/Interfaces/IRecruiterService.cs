using TrustHire.API.DTOs.Recruiters;
using TrustHire.API.DTOs.Companies;

namespace TrustHire.API.Interfaces
{
    public interface IRecruiterService
    {
        Task<RecruiterProfileResponse?> GetProfileAsync(
            int recruiterUserId,
            CancellationToken cancellationToken);

        Task<RecruiterProfileResponse?> UpdateProfileAsync(
            int recruiterUserId,
            UpdateRecruiterProfileRequest request,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<RecruiterCompanyResponse>> GetCompaniesAsync(
            int recruiterUserId,
            CancellationToken cancellationToken);

        Task<RecruiterCompanyResponse?> GetCompanyAsync(
            int recruiterUserId,
            int companyId,
            CancellationToken cancellationToken);

        Task<RecruiterCompanyResponse> CreateCompanyAsync(
            int recruiterUserId,
            CompanyCreateRequest request,
            CancellationToken cancellationToken);

        Task<RecruiterCompanyResponse?> UpdateCompanyAsync(
            int recruiterUserId,
            int companyId,
            CompanyUpdateRequest request,
            CancellationToken cancellationToken);

        Task<RecruiterCompanyVerificationResponse?> GetCompanyVerificationStatusAsync(
            int recruiterUserId,
            int companyId,
            CancellationToken cancellationToken);

        Task<RecruiterCompanyVerificationResponse?> SubmitCompanyForVerificationAsync(
            int recruiterUserId,
            int companyId,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<RecruiterJobResponse>> GetJobsAsync(
            int recruiterUserId,
            CancellationToken cancellationToken);

        Task<RecruiterJobResponse?> GetJobAsync(
            int recruiterUserId,
            int jobId,
            CancellationToken cancellationToken);

        Task<RecruiterJobResponse?> CreateJobAsync(
            int recruiterUserId,
            RecruiterJobRequest request,
            CancellationToken cancellationToken);

        Task<RecruiterJobResponse?> UpdateJobAsync(
            int recruiterUserId,
            int jobId,
            RecruiterJobRequest request,
            CancellationToken cancellationToken);

        Task<bool> WithdrawJobAsync(
            int recruiterUserId,
            int jobId,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<RecruiterApplicantResponse>?> GetJobApplicationsAsync(
            int recruiterUserId,
            int jobId,
            CancellationToken cancellationToken);

        Task<RecruiterApplicantResponse?> GetApplicationAsync(
            int recruiterUserId,
            int applicationId,
            CancellationToken cancellationToken);

        Task<RecruiterApplicationStatusUpdateResult> UpdateApplicationStatusAsync(
            int recruiterUserId,
            int applicationId,
            RecruiterApplicationStatusRequest request,
            CancellationToken cancellationToken);
    }
}
