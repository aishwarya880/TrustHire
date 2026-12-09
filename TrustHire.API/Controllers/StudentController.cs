using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrustHire.API.DTOs.Students;
using TrustHire.API.Interfaces;

namespace TrustHire.API.Controllers
{
    [ApiController]
    [Authorize(Policy = "StudentOnly")]
    [Route("api/student")]
    public class StudentController : ControllerBase
    {
        private readonly IStudentService _studentService;

        public StudentController(IStudentService studentService)
        {
            _studentService = studentService;
        }

        [HttpGet("profile")]
        public async Task<ActionResult<StudentProfileResponse>> GetProfile(
            CancellationToken cancellationToken)
        {
            if (!TryGetStudentUserId(out var studentUserId))
            {
                return Unauthorized();
            }

            var profile = await _studentService.GetProfileAsync(
                studentUserId,
                cancellationToken);

            return profile == null ? NotFound() : Ok(profile);
        }

        [HttpPut("profile")]
        public async Task<ActionResult<StudentProfileResponse>> UpdateProfile(
            UpdateStudentProfileRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryGetStudentUserId(out var studentUserId))
            {
                return Unauthorized();
            }

            var profile = await _studentService.UpdateProfileAsync(
                studentUserId,
                request,
                cancellationToken);

            return profile == null ? NotFound() : Ok(profile);
        }

        [HttpGet("jobs")]
        public async Task<ActionResult<IReadOnlyList<StudentJobResponse>>> GetApprovedJobs(
            CancellationToken cancellationToken)
        {
            var jobs = await _studentService.GetApprovedJobsAsync(cancellationToken);
            return Ok(jobs);
        }

        [HttpGet("jobs/{jobId:int}")]
        public async Task<ActionResult<StudentJobResponse>> GetApprovedJob(
            int jobId,
            CancellationToken cancellationToken)
        {
            var job = await _studentService.GetApprovedJobByIdAsync(
                jobId,
                cancellationToken);

            return job == null ? NotFound() : Ok(job);
        }

        [HttpGet("bookmarks")]
        public async Task<ActionResult<IReadOnlyList<StudentBookmarkResponse>>> GetBookmarks(
            CancellationToken cancellationToken)
        {
            if (!TryGetStudentUserId(out var studentUserId))
            {
                return Unauthorized();
            }

            var bookmarks = await _studentService.GetBookmarksAsync(
                studentUserId,
                cancellationToken);
            return Ok(bookmarks);
        }

        [HttpPost("bookmarks/{jobId:int}")]
        public async Task<ActionResult<StudentBookmarkResponse>> AddBookmark(
            int jobId,
            CancellationToken cancellationToken)
        {
            if (!TryGetStudentUserId(out var studentUserId))
            {
                return Unauthorized();
            }

            var bookmark = await _studentService.AddBookmarkAsync(
                studentUserId,
                jobId,
                cancellationToken);

            return bookmark == null ? NotFound() : Ok(bookmark);
        }

        [HttpDelete("bookmarks/{jobId:int}")]
        public async Task<IActionResult> RemoveBookmark(
            int jobId,
            CancellationToken cancellationToken)
        {
            if (!TryGetStudentUserId(out var studentUserId))
            {
                return Unauthorized();
            }

            await _studentService.RemoveBookmarkAsync(
                studentUserId,
                jobId,
                cancellationToken);
            return NoContent();
        }

        [HttpGet("applications")]
        public async Task<ActionResult<IReadOnlyList<StudentApplicationResponse>>> GetApplicationHistory(
            CancellationToken cancellationToken)
        {
            if (!TryGetStudentUserId(out var studentUserId))
            {
                return Unauthorized();
            }

            var applications = await _studentService.GetApplicationHistoryAsync(
                studentUserId,
                cancellationToken);
            return Ok(applications);
        }

        [HttpPost("applications/{jobId:int}")]
        public async Task<ActionResult<StudentApplicationResponse>> ApplyToJob(
            int jobId,
            CancellationToken cancellationToken)
        {
            if (!TryGetStudentUserId(out var studentUserId))
            {
                return Unauthorized();
            }

            var result = await _studentService.ApplyToJobAsync(
                studentUserId,
                jobId,
                cancellationToken);

            if (result.Status == StudentApplicationSubmissionStatus.JobUnavailable)
            {
                return NotFound();
            }

            if (result.Status == StudentApplicationSubmissionStatus.AlreadyApplied)
            {
                return Conflict(new
                {
                    Message = "You have already applied for this job.",
                    Application = result.Application
                });
            }

            return StatusCode(StatusCodes.Status201Created, result.Application);
        }

        private bool TryGetStudentUserId(out int studentUserId)
        {
            return int.TryParse(
                User.FindFirstValue(ClaimTypes.NameIdentifier),
                out studentUserId);
        }
    }
}
