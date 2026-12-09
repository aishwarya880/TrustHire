using System.Text;

namespace TrustHire.API.Configuration
{
    public class JwtOptions
    {
        public const string SectionName = "Jwt";

        public string Issuer { get; set; } = string.Empty;

        public string Audience { get; set; } = string.Empty;

        public string SigningKey { get; set; } = string.Empty;

        public int TokenLifetimeMinutes { get; set; } = 60;

        public void Validate()
        {
            if (string.IsNullOrWhiteSpace(Issuer))
            {
                throw new InvalidOperationException("JWT issuer must be configured.");
            }

            if (string.IsNullOrWhiteSpace(Audience))
            {
                throw new InvalidOperationException("JWT audience must be configured.");
            }

            if (Encoding.UTF8.GetByteCount(SigningKey) < 32)
            {
                throw new InvalidOperationException(
                    "JWT signing key must be at least 32 UTF-8 bytes and must be provided outside source-controlled files.");
            }

            if (TokenLifetimeMinutes is < 1 or > 1440)
            {
                throw new InvalidOperationException(
                    "JWT token lifetime must be between 1 and 1440 minutes.");
            }
        }
    }
}
