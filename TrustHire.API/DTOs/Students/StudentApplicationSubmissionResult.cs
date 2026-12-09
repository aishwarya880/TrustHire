namespace TrustHire.API.DTOs.Students
{
    public enum StudentApplicationSubmissionStatus
    {
        Created,
        AlreadyApplied,
        JobUnavailable
    }

    public class StudentApplicationSubmissionResult
    {
        public StudentApplicationSubmissionStatus Status { get; set; }

        public StudentApplicationResponse? Application { get; set; }
    }
}
