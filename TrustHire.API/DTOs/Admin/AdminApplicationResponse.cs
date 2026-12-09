namespace TrustHire.API.DTOs.Admin
{
    public class AdminApplicationResponse
    {
        public int ApplicationId { get; set; }

        public int JobId { get; set; }

        public string JobTitle { get; set; } = string.Empty;

        public int StudentUserId { get; set; }

        public DateTime AppliedAt { get; set; }

        public string Status { get; set; } = string.Empty;
    }
}
