namespace TrustHire.API.DTOs.Admin
{
    public enum AdminUserStatusChangeOutcome
    {
        Completed,
        NotFound,
        SelfSuspensionDenied,
        LastActiveAdmin
    }

    public class AdminUserStatusChangeResult
    {
        public AdminUserStatusChangeOutcome Outcome { get; set; }

        public AdminUserResponse? User { get; set; }
    }
}
