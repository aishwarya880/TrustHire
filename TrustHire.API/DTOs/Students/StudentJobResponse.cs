namespace TrustHire.API.DTOs.Students
{
    public class StudentJobResponse
    {
        public int JobId { get; set; }

        public int? CompanyId { get; set; }

        public string? CompanyName { get; set; }

        public string? CompanyVerificationStatus { get; set; }

        public string JobTitle { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        public string? Domain { get; set; }

        public string? Technologies { get; set; }

        public string? Skills { get; set; }

        public string? Location { get; set; }

        public string? ExperienceLevel { get; set; }

        public string? RecruiterEmail { get; set; }

        public string? ApplicationUrl { get; set; }

        public decimal? Salary { get; set; }

        public bool HasRegistrationFee { get; set; }

        public DateTime? CreatedAt { get; set; }

        public string JobStatus { get; set; } = "Approved";
    }
}
