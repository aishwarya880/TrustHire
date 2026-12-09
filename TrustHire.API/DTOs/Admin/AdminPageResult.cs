namespace TrustHire.API.DTOs.Admin
{
    public class AdminPageResult<T>
    {
        public IReadOnlyList<T> Items { get; set; } = Array.Empty<T>();

        public int TotalCount { get; set; }
    }
}
