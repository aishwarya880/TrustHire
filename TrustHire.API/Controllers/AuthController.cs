using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrustHire.API.DTOs.Auth;
using TrustHire.API.Interfaces;

namespace TrustHire.API.Controllers
{
    [ApiController]
    [AllowAnonymous]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly ITokenService _tokenService;

        public AuthController(
            IAuthService authService,
            ITokenService tokenService)
        {
            _authService = authService;
            _tokenService = tokenService;
        }

        [HttpPost("register/student")]
        public async Task<IActionResult> RegisterStudent(
            RegisterRequest request,
            CancellationToken cancellationToken)
        {
            var user = await _authService.RegisterStudentAsync(
                request,
                cancellationToken);

            if (user == null)
            {
                return Conflict(new { Message = "An account with this email already exists." });
            }

            return StatusCode(StatusCodes.Status201Created, user);
        }

        [HttpPost("register/recruiter")]
        public async Task<IActionResult> RegisterRecruiter(
            RegisterRequest request,
            CancellationToken cancellationToken)
        {
            var user = await _authService.RegisterRecruiterAsync(
                request,
                cancellationToken);

            if (user == null)
            {
                return Conflict(new { Message = "An account with this email already exists." });
            }

            return StatusCode(StatusCodes.Status201Created, user);
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login(
            LoginRequest request,
            CancellationToken cancellationToken)
        {
            var user = await _authService.LoginAsync(request, cancellationToken);

            if (user == null)
            {
                return Unauthorized(new { Message = "Invalid email or password." });
            }

            return Ok(_tokenService.CreateToken(user));
        }
    }
}
