using System.ComponentModel.DataAnnotations;

namespace TrustHire.API.DTOs.Recruiters
{
    public class RecruiterApplicationStatusRequest
    {
        [Required]
        [StringLength(30)]
        public string Status { get; set; } = string.Empty;
    }
}
