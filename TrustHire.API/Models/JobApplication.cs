namespace TrustHire.API.Models
{
    public class JobApplication
    {
        public int ApplicationId { get; set; }

        public int StudentUserId { get; set; }

        public int JobId { get; set; }

        public DateTime AppliedAt { get; set; }

        public string Status { get; set; } = "Submitted";
    }
}
