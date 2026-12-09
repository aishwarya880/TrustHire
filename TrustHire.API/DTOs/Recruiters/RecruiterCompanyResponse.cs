namespace TrustHire.API.DTOs.Recruiters
{
    public class RecruiterCompanyResponse
    {
        public int CompanyId { get; set; }

        public string CompanyName { get; set; } = string.Empty;

        public string? OfficialDomain { get; set; }

        public string? WebsiteUrl { get; set; }

        public string VerificationStatus { get; set; } = string.Empty;
    }
}
