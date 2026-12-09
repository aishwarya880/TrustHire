using System.ComponentModel.DataAnnotations;

namespace TrustHire.API.DTOs.Auth
{
    public class LoginRequest
    {
        [Required]
        [EmailAddress]
        [StringLength(150)]
        public string Email { get; set; } = string.Empty;

        [Required]
        [StringLength(128)]
        public string Password { get; set; } = string.Empty;
    }
}
