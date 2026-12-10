
using Microsoft.EntityFrameworkCore;
using TrustHire.API.Models;

namespace TrustHire.API.Data
{
    public class TrustHireDbContext : DbContext
    {
        public TrustHireDbContext(DbContextOptions<TrustHireDbContext> options)
            : base(options)
        {
        }

        public DbSet<User> Users { get; set; }

        public DbSet<Company> Companies { get; set; }

        public DbSet<JobListing> JobListings { get; set; }

        public DbSet<Report> Reports { get; set; }

        public DbSet<AnalysisResult> AnalysisResults { get; set; }

        public DbSet<RiskFinding> RiskFindings { get; set; }

        public DbSet<JobApplication> Applications { get; set; }

        public DbSet<JobBookmark> Bookmarks { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>(entity =>
            {
                entity.Property(user => user.FullName).HasMaxLength(100);
                entity.Property(user => user.Email).HasMaxLength(150);
                entity.Property(user => user.PasswordHash).HasMaxLength(255);
                entity.Property(user => user.Role)
                    .HasMaxLength(20)
                    .HasDefaultValue("Student");
                entity.Property(user => user.IsActive)
                    .HasDefaultValue(true);
                entity.Property(user => user.TokenVersion)
                    .HasDefaultValue(0);
                entity.Property(user => user.CreatedAt)
                    .HasDefaultValueSql("sysdatetime()");

                entity.HasIndex(user => user.Email).IsUnique();
            });

            modelBuilder.Entity<Company>(entity =>
            {
                entity.Property(company => company.CompanyName).HasMaxLength(150);
                entity.Property(company => company.OfficialDomain).HasMaxLength(255);
                entity.Property(company => company.WebsiteUrl).HasMaxLength(500);
                entity.Property(company => company.VerificationStatus)
                    .HasMaxLength(30)
                    .HasDefaultValue("Pending");

                entity.HasOne<User>()
                    .WithMany()
                    .HasForeignKey(company => company.OwnerUserId)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            modelBuilder.Entity<JobListing>(entity =>
            {
                entity.Property(job => job.JobTitle).HasMaxLength(150);
                entity.Property(job => job.Domain).HasMaxLength(100);
                entity.Property(job => job.Technologies).HasMaxLength(300);
                entity.Property(job => job.Skills).HasMaxLength(400);
                entity.Property(job => job.Location).HasMaxLength(150);
                entity.Property(job => job.ExperienceLevel).HasMaxLength(120);
                entity.Property(job => job.RecruiterEmail).HasMaxLength(150);
                entity.Property(job => job.ApplicationUrl).HasMaxLength(2048);
                entity.Property(job => job.Salary).HasPrecision(12, 2);
                entity.Property(job => job.HasRegistrationFee)
                    .HasDefaultValue(false);
                entity.Property(job => job.CreatedAt)
                    .HasDefaultValueSql("sysdatetime()");
                entity.Property(job => job.JobStatus)
                    .HasDefaultValue("Pending");

                entity.HasOne(job => job.Company)
                    .WithMany()
                    .HasForeignKey(job => job.CompanyId)
                    .OnDelete(DeleteBehavior.NoAction);

                entity.HasOne<User>()
                    .WithMany()
                    .HasForeignKey(job => job.UserId)
                    .OnDelete(DeleteBehavior.NoAction);

                entity.HasOne<User>()
                    .WithMany()
                    .HasForeignKey(job => job.RecruiterUserId)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            modelBuilder.Entity<Report>(entity =>
            {
                entity.Property(report => report.JobTitle).HasMaxLength(150);
                entity.Property(report => report.CompanyName).HasMaxLength(150);
                entity.Property(report => report.RecruiterEmail).HasMaxLength(150);
                entity.Property(report => report.ApplicationUrl).HasMaxLength(2048);
                entity.Property(report => report.Reason).HasMaxLength(150);
                entity.Property(report => report.Status)
                    .HasMaxLength(30)
                    .HasDefaultValue("Pending");
                entity.Property(report => report.CreatedAt)
                    .HasDefaultValueSql("sysdatetime()");

                entity.HasOne<JobListing>()
                    .WithMany()
                    .HasForeignKey(report => report.JobId)
                    .IsRequired(false)
                    .OnDelete(DeleteBehavior.NoAction);

                entity.HasOne<AnalysisResult>()
                    .WithMany()
                    .HasForeignKey(report => report.AnalysisId)
                    .IsRequired(false)
                    .OnDelete(DeleteBehavior.NoAction);

                entity.HasOne<User>()
                    .WithMany()
                    .HasForeignKey(report => report.UserId)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            modelBuilder.Entity<AnalysisResult>(entity =>
            {
                entity.HasKey(result => result.AnalysisId);
                entity.Property(result => result.JobTitle).HasMaxLength(150);
                entity.Property(result => result.CompanyName).HasMaxLength(150);
                entity.Property(result => result.RecruiterEmail).HasMaxLength(150);
                entity.Property(result => result.ApplicationUrl).HasMaxLength(2048);
                entity.Property(result => result.RiskLevel).HasMaxLength(20);
                entity.Property(result => result.RiskCategory).HasMaxLength(80);
                entity.Property(result => result.AnalyzedAt)
                    .HasDefaultValueSql("sysdatetime()");

                entity.HasOne<JobListing>()
                    .WithMany()
                    .HasForeignKey(result => result.JobId)
                    .IsRequired(false)
                    .OnDelete(DeleteBehavior.NoAction);

                entity.HasOne<User>()
                    .WithMany()
                    .HasForeignKey(result => result.StudentUserId)
                    .IsRequired(false)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            modelBuilder.Entity<RiskFinding>(entity =>
            {
                entity.HasKey(finding => finding.FindingId);
                entity.Property(finding => finding.RuleName).HasMaxLength(100);
                entity.Property(finding => finding.Explanation).HasMaxLength(500);

                entity.HasOne<AnalysisResult>()
                    .WithMany()
                    .HasForeignKey(finding => finding.AnalysisId)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            modelBuilder.Entity<JobApplication>(entity =>
            {
                entity.HasKey(application => application.ApplicationId);
                entity.Property(application => application.AppliedAt)
                    .HasDefaultValueSql("sysdatetime()");
                entity.Property(application => application.Status)
                    .HasMaxLength(30)
                    .HasDefaultValue("Submitted");

                entity.HasIndex(application => new
                    {
                        application.StudentUserId,
                        application.JobId
                    })
                    .IsUnique();

                entity.HasOne<User>()
                    .WithMany()
                    .HasForeignKey(application => application.StudentUserId)
                    .OnDelete(DeleteBehavior.NoAction);

                entity.HasOne<JobListing>()
                    .WithMany()
                    .HasForeignKey(application => application.JobId)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            modelBuilder.Entity<JobBookmark>(entity =>
            {
                entity.HasKey(bookmark => new
                {
                    bookmark.StudentUserId,
                    bookmark.JobId
                });
                entity.Property(bookmark => bookmark.SavedAt)
                    .HasDefaultValueSql("sysdatetime()");

                entity.HasOne<User>()
                    .WithMany()
                    .HasForeignKey(bookmark => bookmark.StudentUserId)
                    .OnDelete(DeleteBehavior.NoAction);

                entity.HasOne<JobListing>()
                    .WithMany()
                    .HasForeignKey(bookmark => bookmark.JobId)
                    .OnDelete(DeleteBehavior.NoAction);
            });
        }
    }
}
