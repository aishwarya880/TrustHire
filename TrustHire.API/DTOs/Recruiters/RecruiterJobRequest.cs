using System.ComponentModel.DataAnnotations;

namespace TrustHire.API.DTOs.Recruiters
{
    public class RecruiterJobRequest
    {
        [Range(1, int.MaxValue)]
        public int CompanyId { get; set; }

        [Required]
        [StringLength(150, MinimumLength = 2)]
        public string JobTitle { get; set; } = string.Empty;

        [Required]
        public string Description { get; set; } = string.Empty;

        [StringLength(2048)]
        [Url]
        public string? ApplicationUrl { get; set; }

        [Range(typeof(decimal), "0", "9999999999.99")]
        public decimal? Salary { get; set; }

        public bool HasRegistrationFee { get; set; }
    }
}
