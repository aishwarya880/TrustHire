namespace TrustHire.API.DTOs.Admin
{
    public class AdminAnalysisResultResponse
    {
        public int AnalysisId { get; set; }

        public int? JobId { get; set; }

        public string? JobTitle { get; set; }

        public string? CompanyName { get; set; }

        public int RiskScore { get; set; }

        public string RiskLevel { get; set; } = string.Empty;

        public string? RiskCategory { get; set; }

        public DateTime? AnalyzedAt { get; set; }
    }
}
