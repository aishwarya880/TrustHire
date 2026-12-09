namespace TrustHire.API.DTOs.Recruiters
{
    public enum RecruiterApplicationStatusUpdateOutcome
    {
        Updated,
        NotFound,
        InvalidStatus,
        InvalidTransition
    }

    public class RecruiterApplicationStatusUpdateResult
    {
        public RecruiterApplicationStatusUpdateOutcome Outcome { get; set; }

        public RecruiterApplicantResponse? Application { get; set; }
    }
}
