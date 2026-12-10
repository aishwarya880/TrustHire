namespace TrustHire.API.Models
{
    public class AnalysisResult
    {
        public int AnalysisId { get; set; }

        public int? JobId { get; set; }

        public int? StudentUserId { get; set; }

        public string? JobTitle { get; set; }

        public string? CompanyName { get; set; }

        public string? RecruiterEmail { get; set; }

        public string? ApplicationUrl { get; set; }

        public string? SubmittedDescription { get; set; }

        public int RiskScore { get; set; }

        public string RiskLevel { get; set; } = string.Empty;

        public string? RiskCategory { get; set; }

        public string? Recommendations { get; set; }

        public DateTime? AnalyzedAt { get; set; }
    }
}
