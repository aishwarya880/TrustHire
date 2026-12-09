using System.IdentityModel.Tokens.Jwt;
using System.Globalization;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using TrustHire.API.Configuration;
using TrustHire.API.DTOs.Auth;
using TrustHire.API.Interfaces;

namespace TrustHire.API.Services
{
    public class JwtTokenService : ITokenService
    {
        public const string TokenVersionClaimType = "token_version";

        private readonly JwtOptions _options;

        public JwtTokenService(IOptions<JwtOptions> options)
        {
            _options = options.Value;
        }

        public AuthResponse CreateToken(UserResponse user)
        {
            var now = DateTime.UtcNow;
            var expiresAt = now.AddMinutes(_options.TokenLifetimeMinutes);
            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()),
                new Claim(ClaimTypes.Name, user.FullName),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Role, user.Role),
                new Claim(
                    TokenVersionClaimType,
                    user.TokenVersion.ToString(CultureInfo.InvariantCulture))
            };
            var signingKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(_options.SigningKey));
            var credentials = new SigningCredentials(
                signingKey,
                SecurityAlgorithms.HmacSha256);
            var token = new JwtSecurityToken(
                issuer: _options.Issuer,
                audience: _options.Audience,
                claims: claims,
                notBefore: now,
                expires: expiresAt,
                signingCredentials: credentials);

            return new AuthResponse
            {
                AccessToken = new JwtSecurityTokenHandler().WriteToken(token),
                ExpiresAtUtc = expiresAt,
                User = user
            };
        }
    }
}
