using TrustHire.API.DTOs.Auth;

namespace TrustHire.API.Interfaces
{
    public interface ITokenService
    {
        AuthResponse CreateToken(UserResponse user);
    }
}
