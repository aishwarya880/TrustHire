using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace TrustHire.API.Models
{
    public class JobListing
    {
        [Key]
        public int JobId { get; set; }

        public int? UserId { get; set; }

        [JsonIgnore]
        public int? RecruiterUserId { get; set; }

        public int? CompanyId { get; set; }

        public string JobTitle { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        public string? Domain { get; set; }

        public string? Technologies { get; set; }

        public string? Skills { get; set; }

        public string? Location { get; set; }

        public string? ExperienceLevel { get; set; }

        public string? RecruiterEmail { get; set; }

        public string? ApplicationUrl { get; set; }

        public Company? Company { get; set; }

        public decimal? Salary { get; set; }

        public bool HasRegistrationFee { get; set; }

        public DateTime? CreatedAt { get; set; }

        public string JobStatus { get; set; } = "Pending";
    }
}
