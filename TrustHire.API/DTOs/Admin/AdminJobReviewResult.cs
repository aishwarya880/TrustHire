namespace TrustHire.API.DTOs.Admin
{
    public enum AdminJobReviewAction
    {
        Approve,
        Reject
    }

    public enum AdminJobReviewOutcome
    {
        Completed,
        NotFound,
        InvalidTransition
    }

    public class AdminJobReviewResult
    {
        public AdminJobReviewOutcome Outcome { get; set; }
    }
}
