namespace TrustHire.API.DTOs.Admin
{
    public class AdminJobResponse
    {
        public int JobId { get; set; }

        public int? UserId { get; set; }

        public int? CompanyId { get; set; }

        public string JobTitle { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        public string? Domain { get; set; }

        public string? Technologies { get; set; }

        public string? Skills { get; set; }

        public string? Location { get; set; }

        public string? ExperienceLevel { get; set; }

        public string? RecruiterEmail { get; set; }

        public string? ApplicationUrl { get; set; }

        public AdminJobCompanyResponse? Company { get; set; }

        public decimal? Salary { get; set; }

        public bool HasRegistrationFee { get; set; }

        public bool HasRegistrationFeeWarning { get; set; }

        public bool IsSuspicious { get; set; }

        public IReadOnlyList<string> SuspiciousReasons { get; set; } =
            Array.Empty<string>();

        public DateTime? CreatedAt { get; set; }

        public string JobStatus { get; set; } = string.Empty;
    }
}
