using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrustHire.API.DTOs.Companies;
using TrustHire.API.DTOs.Recruiters;
using TrustHire.API.Interfaces;

namespace TrustHire.API.Controllers
{
    [ApiController]
    [Authorize(Policy = "RecruiterOnly")]
    [Route("api/recruiter")]
    public class RecruiterController : ControllerBase
    {
        private readonly IRecruiterService _recruiterService;

        public RecruiterController(IRecruiterService recruiterService)
        {
            _recruiterService = recruiterService;
        }

        [HttpGet("profile")]
        public async Task<ActionResult<RecruiterProfileResponse>> GetProfile(
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var profile = await _recruiterService.GetProfileAsync(
                recruiterUserId,
                cancellationToken);

            return profile == null ? NotFound() : Ok(profile);
        }

        [HttpPut("profile")]
        public async Task<ActionResult<RecruiterProfileResponse>> UpdateProfile(
            UpdateRecruiterProfileRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var profile = await _recruiterService.UpdateProfileAsync(
                recruiterUserId,
                request,
                cancellationToken);

            return profile == null ? NotFound() : Ok(profile);
        }

        [HttpGet("companies")]
        public async Task<ActionResult<IReadOnlyList<RecruiterCompanyResponse>>> GetCompanies(
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var companies = await _recruiterService.GetCompaniesAsync(
                recruiterUserId,
                cancellationToken);
            return Ok(companies);
        }

        [HttpGet("companies/{companyId:int}")]
        public async Task<ActionResult<RecruiterCompanyResponse>> GetCompany(
            int companyId,
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var company = await _recruiterService.GetCompanyAsync(
                recruiterUserId,
                companyId,
                cancellationToken);

            return company == null ? NotFound() : Ok(company);
        }

        [HttpPost("companies")]
        public async Task<ActionResult<RecruiterCompanyResponse>> CreateCompany(
            CompanyCreateRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var company = await _recruiterService.CreateCompanyAsync(
                recruiterUserId,
                request,
                cancellationToken);

            return CreatedAtAction(
                nameof(GetCompany),
                new { companyId = company.CompanyId },
                company);
        }

        [HttpPut("companies/{companyId:int}")]
        public async Task<ActionResult<RecruiterCompanyResponse>> UpdateCompany(
            int companyId,
            CompanyUpdateRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var company = await _recruiterService.UpdateCompanyAsync(
                recruiterUserId,
                companyId,
                request,
                cancellationToken);

            return company == null ? NotFound() : Ok(company);
        }

        [HttpGet("companies/{companyId:int}/verification")]
        public async Task<ActionResult<RecruiterCompanyVerificationResponse>>
            GetCompanyVerificationStatus(
                int companyId,
                CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var status = await _recruiterService.GetCompanyVerificationStatusAsync(
                recruiterUserId,
                companyId,
                cancellationToken);

            return status == null ? NotFound() : Ok(status);
        }

        [HttpPost("companies/{companyId:int}/verification")]
        public async Task<ActionResult<RecruiterCompanyVerificationResponse>>
            SubmitCompanyForVerification(
                int companyId,
                CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var status = await _recruiterService.SubmitCompanyForVerificationAsync(
                recruiterUserId,
                companyId,
                cancellationToken);

            if (status == null)
            {
                return NotFound();
            }

            if (status.VerificationStatus == "Verified")
            {
                return Conflict("This company is already verified.");
            }

            return Ok(status);
        }

        [HttpGet("jobs")]
        public async Task<ActionResult<IReadOnlyList<RecruiterJobResponse>>> GetJobs(
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var jobs = await _recruiterService.GetJobsAsync(
                recruiterUserId,
                cancellationToken);
            return Ok(jobs);
        }

        [HttpPost("jobs")]
        public async Task<ActionResult<RecruiterJobResponse>> CreateJob(
            RecruiterJobRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var job = await _recruiterService.CreateJobAsync(
                recruiterUserId,
                request,
                cancellationToken);

            if (job == null)
            {
                return NotFound("The company was not found or is not owned by this recruiter.");
            }

            return CreatedAtAction(
                nameof(GetJob),
                new { jobId = job.JobId },
                job);
        }

        [HttpGet("jobs/{jobId:int}")]
        public async Task<ActionResult<RecruiterJobResponse>> GetJob(
            int jobId,
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var job = await _recruiterService.GetJobAsync(
                recruiterUserId,
                jobId,
                cancellationToken);

            return job == null ? NotFound() : Ok(job);
        }

        [HttpPut("jobs/{jobId:int}")]
        public async Task<ActionResult<RecruiterJobResponse>> UpdateJob(
            int jobId,
            RecruiterJobRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var job = await _recruiterService.UpdateJobAsync(
                recruiterUserId,
                jobId,
                request,
                cancellationToken);

            return job == null
                ? NotFound("The job was not found or its company is not owned by this recruiter.")
                : Ok(job);
        }

        [HttpDelete("jobs/{jobId:int}")]
        public async Task<IActionResult> WithdrawJob(
            int jobId,
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var withdrawn = await _recruiterService.WithdrawJobAsync(
                recruiterUserId,
                jobId,
                cancellationToken);

            return withdrawn ? NoContent() : NotFound();
        }

        [HttpGet("jobs/{jobId:int}/applications")]
        public async Task<ActionResult<IReadOnlyList<RecruiterApplicantResponse>>> GetJobApplications(
            int jobId,
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var applications = await _recruiterService.GetJobApplicationsAsync(
                recruiterUserId,
                jobId,
                cancellationToken);

            return applications == null ? NotFound() : Ok(applications);
        }

        [HttpGet("applications/{applicationId:int}")]
        public async Task<ActionResult<RecruiterApplicantResponse>> GetApplication(
            int applicationId,
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var application = await _recruiterService.GetApplicationAsync(
                recruiterUserId,
                applicationId,
                cancellationToken);

            return application == null ? NotFound() : Ok(application);
        }

        [HttpPut("applications/{applicationId:int}/status")]
        public async Task<ActionResult<RecruiterApplicantResponse>> UpdateApplicationStatus(
            int applicationId,
            RecruiterApplicationStatusRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryGetRecruiterUserId(out var recruiterUserId))
            {
                return Unauthorized();
            }

            var result = await _recruiterService.UpdateApplicationStatusAsync(
                recruiterUserId,
                applicationId,
                request,
                cancellationToken);

            return result.Outcome switch
            {
                RecruiterApplicationStatusUpdateOutcome.Updated => Ok(result.Application),
                RecruiterApplicationStatusUpdateOutcome.NotFound => NotFound(),
                RecruiterApplicationStatusUpdateOutcome.InvalidStatus =>
                    BadRequest("The requested application status is not supported."),
                RecruiterApplicationStatusUpdateOutcome.InvalidTransition =>
                    Conflict("The application status transition is not allowed."),
                _ => StatusCode(StatusCodes.Status500InternalServerError)
            };
        }

        private bool TryGetRecruiterUserId(out int recruiterUserId)
        {
            return int.TryParse(
                User.FindFirstValue(ClaimTypes.NameIdentifier),
                out recruiterUserId);
        }
    }
}
