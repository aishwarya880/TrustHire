namespace TrustHire.API.DTOs.Students
{
    public class StudentApplicationResponse
    {
        public int ApplicationId { get; set; }

        public DateTime AppliedAt { get; set; }

        public string Status { get; set; } = string.Empty;

        public StudentJobResponse Job { get; set; } = new();
    }
}
