using System.ComponentModel.DataAnnotations;

namespace TrustHire.API.DTOs.Admin
{
    public class AdminApplicationListRequest
    {
        [Range(1, int.MaxValue)]
        public int? JobId { get; set; }

        [Range(1, int.MaxValue)]
        public int? StudentUserId { get; set; }

        [StringLength(30)]
        public string? Status { get; set; }

        [StringLength(150)]
        public string? Search { get; set; }

        [Range(1, 1000000)]
        public int Page { get; set; } = 1;

        [Range(1, 100)]
        public int PageSize { get; set; } = 20;
    }
}
