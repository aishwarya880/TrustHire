namespace TrustHire.API.DTOs.Admin
{
    public class AdminDashboardResponse
    {
        public int TotalJobs { get; set; }

        public int TotalCompanies { get; set; }

        public int VerifiedCompanies { get; set; }

        public int PendingCompanies { get; set; }

        public int SuspiciousJobs { get; set; }
    }
}
