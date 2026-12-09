using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TrustHire.API.Migrations;

public partial class _20261209050904_AddCompanyOwnershipApplicationsBookmarks : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "OwnerUserId",
            table: "Companies",
            type: "int",
            nullable: true);

        migrationBuilder.CreateIndex(
            name: "IX_JobListings_CompanyId",
            table: "JobListings",
            column: "CompanyId");

        migrationBuilder.CreateIndex(
            name: "IX_JobListings_UserId",
            table: "JobListings",
            column: "UserId");

        migrationBuilder.CreateIndex(
            name: "IX_Reports_JobId",
            table: "Reports",
            column: "JobId");

        migrationBuilder.CreateIndex(
            name: "IX_Reports_UserId",
            table: "Reports",
            column: "UserId");

        migrationBuilder.CreateIndex(
            name: "IX_AnalysisResults_JobId",
            table: "AnalysisResults",
            column: "JobId");

        migrationBuilder.CreateIndex(
            name: "IX_RiskFindings_AnalysisId",
            table: "RiskFindings",
            column: "AnalysisId");

        migrationBuilder.CreateTable(
            name: "Applications",
            columns: table => new
            {
                ApplicationId = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                StudentUserId = table.Column<int>(type: "int", nullable: false),
                JobId = table.Column<int>(type: "int", nullable: false),
                AppliedAt = table.Column<DateTime>(
                    type: "datetime2",
                    nullable: false,
                    defaultValueSql: "sysdatetime()"),
                Status = table.Column<string>(
                    type: "nvarchar(30)",
                    maxLength: 30,
                    nullable: false,
                    defaultValue: "Submitted")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Applications", application => application.ApplicationId);
                table.ForeignKey(
                    name: "FK_Applications_JobListings_JobId",
                    column: application => application.JobId,
                    principalTable: "JobListings",
                    principalColumn: "JobId",
                    onDelete: ReferentialAction.NoAction);
                table.ForeignKey(
                    name: "FK_Applications_Users_StudentUserId",
                    column: application => application.StudentUserId,
                    principalTable: "Users",
                    principalColumn: "UserId",
                    onDelete: ReferentialAction.NoAction);
            });

        migrationBuilder.CreateTable(
            name: "Bookmarks",
            columns: table => new
            {
                StudentUserId = table.Column<int>(type: "int", nullable: false),
                JobId = table.Column<int>(type: "int", nullable: false),
                SavedAt = table.Column<DateTime>(
                    type: "datetime2",
                    nullable: false,
                    defaultValueSql: "sysdatetime()")
            },
            constraints: table =>
            {
                table.PrimaryKey(
                    "PK_Bookmarks",
                    bookmark => new { bookmark.StudentUserId, bookmark.JobId });
                table.ForeignKey(
                    name: "FK_Bookmarks_JobListings_JobId",
                    column: bookmark => bookmark.JobId,
                    principalTable: "JobListings",
                    principalColumn: "JobId",
                    onDelete: ReferentialAction.NoAction);
                table.ForeignKey(
                    name: "FK_Bookmarks_Users_StudentUserId",
                    column: bookmark => bookmark.StudentUserId,
                    principalTable: "Users",
                    principalColumn: "UserId",
                    onDelete: ReferentialAction.NoAction);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Companies_OwnerUserId",
            table: "Companies",
            column: "OwnerUserId");

        migrationBuilder.CreateIndex(
            name: "IX_Applications_JobId",
            table: "Applications",
            column: "JobId");

        migrationBuilder.CreateIndex(
            name: "IX_Applications_StudentUserId_JobId",
            table: "Applications",
            columns: new[] { "StudentUserId", "JobId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Bookmarks_JobId",
            table: "Bookmarks",
            column: "JobId");

        migrationBuilder.AddForeignKey(
            name: "FK_Companies_Users_OwnerUserId",
            table: "Companies",
            column: "OwnerUserId",
            principalTable: "Users",
            principalColumn: "UserId",
            onDelete: ReferentialAction.NoAction);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql(
            "IF EXISTS (SELECT 1 FROM [dbo].[Applications]) " +
            "OR EXISTS (SELECT 1 FROM [dbo].[Bookmarks]) " +
            "OR EXISTS (SELECT 1 FROM [dbo].[Companies] WHERE [OwnerUserId] IS NOT NULL) " +
            "THROW 51000, 'Rollback blocked because this migration contains data.', 1;");

        migrationBuilder.DropForeignKey(
            name: "FK_Companies_Users_OwnerUserId",
            table: "Companies");

        migrationBuilder.DropIndex(
            name: "IX_Companies_OwnerUserId",
            table: "Companies");

        migrationBuilder.DropColumn(
            name: "OwnerUserId",
            table: "Companies");

        migrationBuilder.DropIndex(
            name: "IX_JobListings_CompanyId",
            table: "JobListings");

        migrationBuilder.DropIndex(
            name: "IX_JobListings_UserId",
            table: "JobListings");

        migrationBuilder.DropIndex(
            name: "IX_Reports_JobId",
            table: "Reports");

        migrationBuilder.DropIndex(
            name: "IX_Reports_UserId",
            table: "Reports");

        migrationBuilder.DropIndex(
            name: "IX_AnalysisResults_JobId",
            table: "AnalysisResults");

        migrationBuilder.DropIndex(
            name: "IX_RiskFindings_AnalysisId",
            table: "RiskFindings");

        migrationBuilder.DropTable(
            name: "Applications");

        migrationBuilder.DropTable(
            name: "Bookmarks");
    }
}
