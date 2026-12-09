namespace TrustHire.API.DTOs.Admin
{
    public enum AdminCompanyReviewAction
    {
        Verify,
        Reject
    }

    public enum AdminCompanyReviewOutcome
    {
        Completed,
        NotFound,
        InvalidTransition
    }

    public class AdminCompanyReviewResult
    {
        public AdminCompanyReviewOutcome Outcome { get; set; }

        public AdminCompanyReviewResponse? Company { get; set; }
    }
}
