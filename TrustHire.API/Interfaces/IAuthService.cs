using TrustHire.API.DTOs.Auth;

namespace TrustHire.API.Interfaces
{
    public interface IAuthService
    {
        Task<UserResponse?> RegisterStudentAsync(
            RegisterRequest request,
            CancellationToken cancellationToken);

        Task<UserResponse?> RegisterRecruiterAsync(
            RegisterRequest request,
            CancellationToken cancellationToken);

        Task<UserResponse?> LoginAsync(
            LoginRequest request,
            CancellationToken cancellationToken);
    }
}
