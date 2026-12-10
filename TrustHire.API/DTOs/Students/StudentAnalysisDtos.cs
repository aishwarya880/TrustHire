using System.ComponentModel.DataAnnotations;

namespace TrustHire.API.DTOs.Students
{
    public class AnalyzeJobRequest
    {
        public int? JobId { get; set; }

        [StringLength(150)]
        public string? JobTitle { get; set; }

        [StringLength(150)]
        public string? CompanyName { get; set; }

        [StringLength(150)]
        [EmailAddress]
        public string? RecruiterEmail { get; set; }

        [StringLength(2048)]
        [Url]
        public string? ApplicationUrl { get; set; }

        [StringLength(8000)]
        public string? Description { get; set; }

        [Range(typeof(decimal), "0", "9999999999.99")]
        public decimal? Salary { get; set; }

        public bool HasRegistrationFee { get; set; }
    }

    public class StudentRiskFindingResponse
    {
        public int FindingId { get; set; }

        public string RuleName { get; set; } = string.Empty;

        public int Points { get; set; }

        public string Explanation { get; set; } = string.Empty;
    }

    public class StudentAnalysisResponse
    {
        public int AnalysisId { get; set; }

        public int? JobId { get; set; }

        public string? JobTitle { get; set; }

        public string? CompanyName { get; set; }

        public string? RecruiterEmail { get; set; }

        public string? ApplicationUrl { get; set; }

        public string? Description { get; set; }

        public int RiskScore { get; set; }

        public string RiskLevel { get; set; } = "Low";

        public string RiskCategory { get; set; } = "Low Risk — Appears Trustworthy";

        public IReadOnlyList<StudentRiskFindingResponse> Findings { get; set; } =
            Array.Empty<StudentRiskFindingResponse>();

        public IReadOnlyList<string> TrustSignals { get; set; } =
            Array.Empty<string>();

        public IReadOnlyList<string> Recommendations { get; set; } =
            Array.Empty<string>();

        public DateTime? AnalyzedAt { get; set; }
    }

    public class CreateStudentReportRequest
    {
        public int? JobId { get; set; }

        public int? AnalysisId { get; set; }

        [StringLength(150)]
        public string? JobTitle { get; set; }

        [StringLength(150)]
        public string? CompanyName { get; set; }

        [StringLength(150)]
        [EmailAddress]
        public string? RecruiterEmail { get; set; }

        [StringLength(2048)]
        [Url]
        public string? ApplicationUrl { get; set; }

        [Required]
        [StringLength(150, MinimumLength = 3)]
        public string Reason { get; set; } = string.Empty;

        [StringLength(2000)]
        public string? Description { get; set; }

        [StringLength(3000)]
        public string? SupportingEvidence { get; set; }
    }

    public class StudentReportResponse
    {
        public int ReportId { get; set; }

        public int? JobId { get; set; }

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
