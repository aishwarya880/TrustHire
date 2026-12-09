namespace TrustHire.API.DTOs.Admin
{
    public class AdminCompanyReviewResponse
    {
        public int CompanyId { get; set; }

        public string CompanyName { get; set; } = string.Empty;

        public string? OfficialDomain { get; set; }

        public string? WebsiteUrl { get; set; }

        public string VerificationStatus { get; set; } = string.Empty;
    }
}
