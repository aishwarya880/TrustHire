namespace TrustHire.API.DTOs.Admin
{
    public class AdminCompanyResponse
    {
        public int CompanyId { get; set; }

        public string CompanyName { get; set; } = string.Empty;

        public string VerificationStatus { get; set; } = string.Empty;
    }
}
