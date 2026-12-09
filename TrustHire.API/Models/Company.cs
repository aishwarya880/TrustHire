namespace TrustHire.API.Models
{
    public class Company
    {
        public int CompanyId { get; set; }

        public string CompanyName { get; set; } = string.Empty;

        public string? OfficialDomain { get; set; }

        public string? WebsiteUrl { get; set; }

        public int? OwnerUserId { get; set; }

        public string VerificationStatus { get; set; } = "Pending";
    }
}