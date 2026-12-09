namespace TrustHire.API.DTOs.Students
{
    public class StudentBookmarkResponse
    {
        public DateTime SavedAt { get; set; }

        public StudentJobResponse Job { get; set; } = new();
    }
}
