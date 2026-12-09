namespace TrustHire.API.DTOs.Admin
{
    public class AdminRejectedCompanyResponse
    {
        public string Message { get; set; } = string.Empty;

        public int CompanyId { get; set; }

        public string CompanyName { get; set; } = string.Empty;

        public string VerificationStatus { get; set; } = string.Empty;
    }
}
