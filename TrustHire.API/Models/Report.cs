namespace TrustHire.API.Models
{
    public class Report
    {
        public int ReportId { get; set; }

        public int? JobId { get; set; }

        public int UserId { get; set; }

        public int? AnalysisId { get; set; }

        public string? JobTitle { get; set; }

        public string? CompanyName { get; set; }

        public string? RecruiterEmail { get; set; }

        public string? ApplicationUrl { get; set; }

        public string Reason { get; set; } = string.Empty;

        public string? Description { get; set; }

        public string? SupportingEvidence { get; set; }

        public string Status { get; set; } = "Pending";

        public DateTime? CreatedAt { get; set; }
    }
}
