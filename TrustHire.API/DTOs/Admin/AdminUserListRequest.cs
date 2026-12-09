using System.ComponentModel.DataAnnotations;

namespace TrustHire.API.DTOs.Admin
{
    public class AdminUserListRequest
    {
        [StringLength(20)]
        public string? Role { get; set; }

        [StringLength(150)]
        public string? Search { get; set; }

        [Range(1, 1000000)]
        public int Page { get; set; } = 1;

        [Range(1, 100)]
        public int PageSize { get; set; } = 20;
    }
}
