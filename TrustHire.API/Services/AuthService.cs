using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using TrustHire.API.Data;
using TrustHire.API.DTOs.Auth;
using TrustHire.API.Interfaces;
using TrustHire.API.Models;

namespace TrustHire.API.Services
{
    public class AuthService : IAuthService
    {
        private readonly TrustHireDbContext _dbContext;
        private readonly IPasswordHasher<User> _passwordHasher;

        public AuthService(
            TrustHireDbContext dbContext,
            IPasswordHasher<User> passwordHasher)
        {
            _dbContext = dbContext;
            _passwordHasher = passwordHasher;
        }

        public Task<UserResponse?> RegisterStudentAsync(
            RegisterRequest request,
            CancellationToken cancellationToken)
        {
            return RegisterAsync(request, "Student", cancellationToken);
        }

        public Task<UserResponse?> RegisterRecruiterAsync(
            RegisterRequest request,
            CancellationToken cancellationToken)
        {
            return RegisterAsync(request, "Recruiter", cancellationToken);
        }

        public async Task<UserResponse?> LoginAsync(
            LoginRequest request,
            CancellationToken cancellationToken)
        {
            var email = NormalizeEmail(request.Email);
            var user = await _dbContext.Users
                .FirstOrDefaultAsync(
                    existingUser => existingUser.Email.ToLower() == email,
                    cancellationToken);

            if (user == null ||
                !user.IsActive ||
                user.Role is not ("Student" or "Recruiter" or "Admin") ||
                !user.PasswordHash.StartsWith("AQAAAA", StringComparison.Ordinal))
            {
                return null;
            }

            var verificationResult = _passwordHasher.VerifyHashedPassword(
                user,
                user.PasswordHash,
                request.Password);

            if (verificationResult == PasswordVerificationResult.Failed)
            {
                return null;
            }

            return ToUserResponse(user);
        }

        private async Task<UserResponse?> RegisterAsync(
            RegisterRequest request,
            string role,
            CancellationToken cancellationToken)
        {
            var email = NormalizeEmail(request.Email);
            var emailExists = await _dbContext.Users
                .AnyAsync(
                    existingUser => existingUser.Email.ToLower() == email,
                    cancellationToken);

            if (emailExists)
            {
                return null;
            }

            var user = new User
            {
                FullName = request.FullName.Trim(),
                Email = email,
                Role = role
            };
            user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

            _dbContext.Users.Add(user);

            try
            {
                await _dbContext.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException exception)
                when (exception.InnerException is SqlException { Number: 2601 or 2627 })
            {
                return null;
            }

            return ToUserResponse(user);
        }

        private static string NormalizeEmail(string email)
        {
            return email.Trim().ToLowerInvariant();
        }

        private static UserResponse ToUserResponse(User user)
        {
            return new UserResponse
            {
                UserId = user.UserId,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role,
                TokenVersion = user.TokenVersion
            };
        }
    }
}
