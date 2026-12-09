namespace TrustHire.API.DTOs.Recruiters
{
    public class RecruiterApplicantResponse
    {
        public int ApplicationId { get; set; }

        public int JobId { get; set; }

        public string JobTitle { get; set; } = string.Empty;

        public string StudentFullName { get; set; } = string.Empty;

        public string StudentEmail { get; set; } = string.Empty;

        public DateTime AppliedAt { get; set; }

        public string Status { get; set; } = string.Empty;
    }
}
