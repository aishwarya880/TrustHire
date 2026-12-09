namespace TrustHire.API.DTOs.Auth
{
    public class AuthResponse
    {
        public string AccessToken { get; set; } = string.Empty;

        public DateTime ExpiresAtUtc { get; set; }

        public UserResponse User { get; set; } = new();
    }
}
