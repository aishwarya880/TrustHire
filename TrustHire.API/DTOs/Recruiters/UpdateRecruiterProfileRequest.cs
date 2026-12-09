using System.ComponentModel.DataAnnotations;

namespace TrustHire.API.DTOs.Recruiters
{
    public class UpdateRecruiterProfileRequest
    {
        [Required]
        [StringLength(100, MinimumLength = 2)]
        public string FullName { get; set; } = string.Empty;
    }
}
