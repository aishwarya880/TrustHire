
using System.Globalization;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrustHire.API.DTOs.Admin;
using TrustHire.API.Interfaces;

namespace TrustHire.API.Controllers
{
    [ApiController]
    [Authorize(Policy = "AdminOnly")]
    [Route("api/admin")]
    public class AdminController : ControllerBase
    {
        private readonly IAdminService _adminService;

        public AdminController(IAdminService adminService)
        {
            _adminService = adminService;
        }

        [HttpGet("dashboard")]
        public async Task<ActionResult<AdminDashboardResponse>> GetDashboard(
            CancellationToken cancellationToken)
        {
            return Ok(await _adminService.GetDashboardAsync(cancellationToken));
        }

        [HttpGet("users")]
        public async Task<ActionResult<IReadOnlyList<AdminUserResponse>>> GetUsers(
            [FromQuery] AdminUserListRequest request,
            CancellationToken cancellationToken)
        {
            var result = await _adminService.GetUsersAsync(request, cancellationToken);
            SetPaginationHeaders(result.TotalCount, request.Page, request.PageSize);
            return Ok(result.Items);
        }

        [HttpGet("users/{id:int}")]
        public async Task<ActionResult<AdminUserResponse>> GetUser(
            int id,
            CancellationToken cancellationToken)
        {
            var user = await _adminService.GetUserAsync(id, cancellationToken);
            return user == null ? NotFound("User not found.") : Ok(user);
        }

        [HttpPut("users/{id:int}/suspend")]
        public Task<ActionResult<AdminUserResponse>> SuspendUser(
            int id,
            CancellationToken cancellationToken)
        {
            return SetUserActiveStatusAsync(id, isActive: false, cancellationToken);
        }

        [HttpPut("users/{id:int}/activate")]
        public Task<ActionResult<AdminUserResponse>> ActivateUser(
            int id,
            CancellationToken cancellationToken)
        {
            return SetUserActiveStatusAsync(id, isActive: true, cancellationToken);
        }

        [HttpGet("jobs")]
        public async Task<ActionResult<IReadOnlyList<AdminJobResponse>>> GetAllJobs(
            [FromQuery] AdminJobListRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryNormalizeJobStatus(request.Status, out var normalizedStatus))
            {
                return BadRequest("Status must be Pending, Approved, Rejected, or Withdrawn.");
            }

            var result = await _adminService.GetJobsAsync(
                normalizedStatus,
                request.Search,
                request.Page,
                request.PageSize,
                cancellationToken);

            SetPaginationHeaders(result.TotalCount, request.Page, request.PageSize);
            return Ok(result.Jobs);
        }

        [HttpGet("jobs/suspicious")]
        public async Task<ActionResult<IReadOnlyList<AdminJobResponse>>> GetSuspiciousJobs(
            [FromQuery] AdminJobListRequest request,
            CancellationToken cancellationToken)
        {
            if (!TryNormalizeJobStatus(request.Status, out var normalizedStatus))
            {
                return BadRequest("Status must be Pending, Approved, Rejected, or Withdrawn.");
            }

            var result = await _adminService.GetSuspiciousJobsAsync(
                normalizedStatus,
                request.Search,
                request.Page,
                request.PageSize,
                cancellationToken);

            SetPaginationHeaders(result.TotalCount, request.Page, request.PageSize);
            return Ok(result.Jobs);
        }

        [HttpGet("reports")]
        public async Task<ActionResult<IReadOnlyList<AdminReportResponse>>> GetReports(
            [FromQuery] AdminReportListRequest request,
            CancellationToken cancellationToken)
        {
            var result = await _adminService.GetReportsAsync(request, cancellationToken);
            SetPaginationHeaders(result.TotalCount, request.Page, request.PageSize);
            return Ok(result.Items);
        }

        [HttpGet("reports/{reportId:int}")]
        public async Task<ActionResult<AdminReportResponse>> GetReport(
            int reportId,
            CancellationToken cancellationToken)
        {
            var report = await _adminService.GetReportAsync(reportId, cancellationToken);
            return report == null ? NotFound("Report not found.") : Ok(report);
        }

        [HttpGet("analysis-results")]
        public async Task<ActionResult<IReadOnlyList<AdminAnalysisResultResponse>>>
            GetAnalysisResults(
                [FromQuery] AdminAnalysisResultListRequest request,
                CancellationToken cancellationToken)
        {
            var result = await _adminService.GetAnalysisResultsAsync(
                request,
                cancellationToken);
            SetPaginationHeaders(result.TotalCount, request.Page, request.PageSize);
            return Ok(result.Items);
        }

        [HttpGet("analysis-results/{analysisId:int}")]
        public async Task<ActionResult<AdminAnalysisResultResponse>> GetAnalysisResult(
            int analysisId,
            CancellationToken cancellationToken)
        {
            var analysis = await _adminService.GetAnalysisResultAsync(
                analysisId,
                cancellationToken);
            return analysis == null
                ? NotFound("Analysis result not found.")
                : Ok(analysis);
        }

        [HttpGet("risk-findings")]
        public async Task<ActionResult<IReadOnlyList<AdminRiskFindingResponse>>>
            GetRiskFindings(
                [FromQuery] AdminRiskFindingListRequest request,
                CancellationToken cancellationToken)
        {
            var result = await _adminService.GetRiskFindingsAsync(
                request,
                cancellationToken);
            SetPaginationHeaders(result.TotalCount, request.Page, request.PageSize);
            return Ok(result.Items);
        }

        [HttpGet("risk-findings/{findingId:int}")]
        public async Task<ActionResult<AdminRiskFindingResponse>> GetRiskFinding(
            int findingId,
            CancellationToken cancellationToken)
        {
            var finding = await _adminService.GetRiskFindingAsync(
                findingId,
                cancellationToken);
            return finding == null
                ? NotFound("Risk finding not found.")
                : Ok(finding);
        }

        [HttpGet("applications")]
        public async Task<ActionResult<IReadOnlyList<AdminApplicationResponse>>>
            GetApplications(
                [FromQuery] AdminApplicationListRequest request,
                CancellationToken cancellationToken)
        {
            var result = await _adminService.GetApplicationsAsync(
                request,
                cancellationToken);
            SetPaginationHeaders(result.TotalCount, request.Page, request.PageSize);
            return Ok(result.Items);
        }

        [HttpGet("applications/{applicationId:int}")]
        public async Task<ActionResult<AdminApplicationResponse>> GetApplication(
            int applicationId,
            CancellationToken cancellationToken)
        {
            var application = await _adminService.GetApplicationAsync(
                applicationId,
                cancellationToken);
            return application == null
                ? NotFound("Application not found.")
                : Ok(application);
        }

        [HttpGet("jobs/{id:int}")]
        public async Task<ActionResult<AdminJobResponse>> GetJob(
            int id,
            CancellationToken cancellationToken)
        {
            var job = await _adminService.GetJobAsync(id, cancellationToken);
            return job == null ? NotFound("Job not found.") : Ok(job);
        }

        [HttpGet("companies")]
        public async Task<ActionResult<IReadOnlyList<AdminCompanyReviewResponse>>> GetCompanies(
            [FromQuery] string? status,
            CancellationToken cancellationToken)
        {
            if (!TryNormalizeCompanyStatus(status, out var normalizedStatus))
            {
                return BadRequest("Status must be Pending, Verified, or Rejected.");
            }

            return Ok(await _adminService.GetCompaniesAsync(
                normalizedStatus,
                cancellationToken));
        }

        [HttpGet("companies/{id:int}")]
        public async Task<ActionResult<AdminCompanyReviewResponse>> GetCompany(
            int id,
            CancellationToken cancellationToken)
        {
            var company = await _adminService.GetCompanyAsync(id, cancellationToken);
            return company == null ? NotFound("Company not found.") : Ok(company);
        }

        [HttpPut("jobs/{id}/approve")]
        public async Task<IActionResult> ApproveJob(
            int id,
            CancellationToken cancellationToken)
        {
            var result = await _adminService.ReviewJobAsync(
                id,
                AdminJobReviewAction.Approve,
                cancellationToken);
            return result.Outcome switch
            {
                AdminJobReviewOutcome.Completed =>
                    Ok(new { message = "Job approved successfully." }),
                AdminJobReviewOutcome.NotFound => NotFound("Job not found."),
                AdminJobReviewOutcome.InvalidTransition =>
                    Conflict("The job status transition is not allowed."),
                _ => StatusCode(StatusCodes.Status500InternalServerError)
            };
        }

        [HttpPut("jobs/{id}/reject")]
        public async Task<IActionResult> RejectJob(
            int id,
            CancellationToken cancellationToken)
        {
            var result = await _adminService.ReviewJobAsync(
                id,
                AdminJobReviewAction.Reject,
                cancellationToken);
            return result.Outcome switch
            {
                AdminJobReviewOutcome.Completed =>
                    Ok(new { message = "Job rejected successfully." }),
                AdminJobReviewOutcome.NotFound => NotFound("Job not found."),
                AdminJobReviewOutcome.InvalidTransition =>
                    Conflict("The job status transition is not allowed."),
                _ => StatusCode(StatusCodes.Status500InternalServerError)
            };
        }

        [HttpPut("companies/{id:int}/verify")]
        public async Task<ActionResult<AdminCompanyResponse>> VerifyCompany(
            int id,
            CancellationToken cancellationToken)
        {
            var result = await _adminService.ReviewCompanyAsync(
                id,
                AdminCompanyReviewAction.Verify,
                cancellationToken);
            return result.Outcome switch
            {
                AdminCompanyReviewOutcome.Completed => Ok(new AdminCompanyResponse
                {
                    CompanyId = result.Company!.CompanyId,
                    CompanyName = result.Company.CompanyName,
                    VerificationStatus = result.Company.VerificationStatus
                }),
                AdminCompanyReviewOutcome.NotFound => NotFound("Company not found."),
                AdminCompanyReviewOutcome.InvalidTransition =>
                    Conflict("Only pending companies can be verified."),
                _ => StatusCode(StatusCodes.Status500InternalServerError)
            };
        }

        private static bool TryNormalizeCompanyStatus(
            string? status,
            out string? normalizedStatus)
        {
            normalizedStatus = null;
            if (status == null)
            {
                return true;
            }

            switch (status.Trim().ToUpperInvariant())
            {
                case "PENDING":
                    normalizedStatus = "Pending";
                    return true;
                case "VERIFIED":
                    normalizedStatus = "Verified";
                    return true;
                case "REJECTED":
                    normalizedStatus = "Rejected";
                    return true;
                default:
                    return false;
            }
        }

        private static bool TryNormalizeJobStatus(
            string? status,
            out string? normalizedStatus)
        {
            normalizedStatus = null;
            if (status == null)
            {
                return true;
            }

            switch (status.Trim().ToUpperInvariant())
            {
                case "PENDING":
                    normalizedStatus = "Pending";
                    return true;
                case "APPROVED":
                    normalizedStatus = "Approved";
                    return true;
                case "REJECTED":
                    normalizedStatus = "Rejected";
                    return true;
                case "WITHDRAWN":
                    normalizedStatus = "Withdrawn";
                    return true;
                default:
                    return false;
            }
        }

        private void SetPaginationHeaders(int totalCount, int page, int pageSize)
        {
            Response.Headers["X-Total-Count"] = totalCount.ToString(CultureInfo.InvariantCulture);
            Response.Headers["X-Page"] = page.ToString(CultureInfo.InvariantCulture);
            Response.Headers["X-Page-Size"] = pageSize.ToString(CultureInfo.InvariantCulture);
        }

        private async Task<ActionResult<AdminUserResponse>> SetUserActiveStatusAsync(
            int userId,
            bool isActive,
            CancellationToken cancellationToken)
        {
            if (!int.TryParse(
                    User.FindFirstValue(ClaimTypes.NameIdentifier),
                    out var adminUserId))
            {
                return Unauthorized();
            }

            var result = await _adminService.SetUserActiveStatusAsync(
                userId,
                isActive,
                adminUserId,
                cancellationToken);
            return result.Outcome switch
            {
                AdminUserStatusChangeOutcome.Completed => Ok(result.User),
                AdminUserStatusChangeOutcome.NotFound =>
                    NotFound("User not found."),
                AdminUserStatusChangeOutcome.SelfSuspensionDenied =>
                    Conflict("Administrators cannot suspend their own account."),
                AdminUserStatusChangeOutcome.LastActiveAdmin =>
                    Conflict("The last active administrator cannot be suspended."),
                _ => StatusCode(StatusCodes.Status500InternalServerError)
            };
        }
    }
}
