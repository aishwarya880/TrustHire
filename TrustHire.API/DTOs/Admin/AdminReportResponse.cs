namespace TrustHire.API.DTOs.Admin
{
    public class AdminReportResponse
    {
        public int ReportId { get; set; }

        public int JobId { get; set; }

        public int UserId { get; set; }

        public string Reason { get; set; } = string.Empty;

        public string? Description { get; set; }

        public string Status { get; set; } = string.Empty;

        public DateTime? CreatedAt { get; set; }
    }
}
