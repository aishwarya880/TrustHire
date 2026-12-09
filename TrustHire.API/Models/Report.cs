namespace TrustHire.API.Models
{
    public class Report
    {
        public int ReportId { get; set; }

        public int JobId { get; set; }

        public int UserId { get; set; }

        public string Reason { get; set; } = string.Empty;

        public string? Description { get; set; }

        public string Status { get; set; } = "Pending";

        public DateTime? CreatedAt { get; set; }
    }
}
