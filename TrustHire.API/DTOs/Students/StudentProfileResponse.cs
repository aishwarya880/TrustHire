namespace TrustHire.API.DTOs.Students
{
    public class StudentProfileResponse
    {
        public int UserId { get; set; }

        public string FullName { get; set; } = string.Empty;

        public string Email { get; set; } = string.Empty;

        public DateTime? CreatedAt { get; set; }
    }
}
