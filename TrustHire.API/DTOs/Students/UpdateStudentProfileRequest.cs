using System.ComponentModel.DataAnnotations;

namespace TrustHire.API.DTOs.Students
{
    public class UpdateStudentProfileRequest
    {
        [Required]
        [StringLength(100, MinimumLength = 2)]
        public string FullName { get; set; } = string.Empty;
    }
}
