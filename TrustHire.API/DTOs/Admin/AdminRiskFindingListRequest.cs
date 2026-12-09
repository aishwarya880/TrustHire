using System.ComponentModel.DataAnnotations;

namespace TrustHire.API.DTOs.Admin
{
    public class AdminRiskFindingListRequest
    {
        [Range(1, int.MaxValue)]
        public int? AnalysisId { get; set; }

        [StringLength(100)]
        public string? RuleName { get; set; }

        [Range(1, 1000000)]
        public int Page { get; set; } = 1;

        [Range(1, 100)]
        public int PageSize { get; set; } = 20;
    }
}
