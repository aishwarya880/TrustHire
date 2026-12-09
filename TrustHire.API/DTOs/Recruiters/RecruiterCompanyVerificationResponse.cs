namespace TrustHire.API.DTOs.Recruiters
{
    public class RecruiterCompanyVerificationResponse
    {
        public int CompanyId { get; set; }

        public string CompanyName { get; set; } = string.Empty;

        public string VerificationStatus { get; set; } = string.Empty;
    }
}
