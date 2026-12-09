namespace TrustHire.API.Models
{
    public class JobBookmark
    {
        public int StudentUserId { get; set; }

        public int JobId { get; set; }

        public DateTime SavedAt { get; set; }
    }
}
