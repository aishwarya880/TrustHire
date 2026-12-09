namespace TrustHire.API.Models
{
    public class AnalysisResult
    {
        public int AnalysisId { get; set; }

        public int JobId { get; set; }

        public int RiskScore { get; set; }

        public string RiskLevel { get; set; } = string.Empty;

        public DateTime? AnalyzedAt { get; set; }
    }
}
