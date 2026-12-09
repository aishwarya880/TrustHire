namespace TrustHire.API.DTOs.Recruiters
{
    public class RecruiterJobResponse
    {
        public int JobId { get; set; }

        public int CompanyId { get; set; }

        public string CompanyName { get; set; } = string.Empty;

        public string JobTitle { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        public string? RecruiterEmail { get; set; }

        public string? ApplicationUrl { get; set; }

        public decimal? Salary { get; set; }

        public bool HasRegistrationFee { get; set; }

        public DateTime? CreatedAt { get; set; }

        public string JobStatus { get; set; } = string.Empty;
    }
}
