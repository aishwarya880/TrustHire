namespace TrustHire.API.DTOs.Admin
{
    public class AdminJobPageResult
    {
        public IReadOnlyList<AdminJobResponse> Jobs { get; set; } =
            Array.Empty<AdminJobResponse>();

        public int TotalCount { get; set; }
    }
}
