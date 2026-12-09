namespace TrustHire.API.Models
{
    public class RiskFinding
    {
        public int FindingId { get; set; }

        public int AnalysisId { get; set; }

        public string RuleName { get; set; } = string.Empty;

        public int Points { get; set; }

        public string Explanation { get; set; } = string.Empty;
    }
}
