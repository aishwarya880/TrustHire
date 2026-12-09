using System.ComponentModel.DataAnnotations;

namespace TrustHire.API.DTOs.Companies
{
    public class CompanyUpdateRequest
    {
        [Required]
        [StringLength(150, MinimumLength = 2)]
        public string CompanyName { get; set; } = string.Empty;

        [StringLength(255)]
        public string? OfficialDomain { get; set; }

        [StringLength(500)]
        [Url]
        public string? WebsiteUrl { get; set; }
    }
}
