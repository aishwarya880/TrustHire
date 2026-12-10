using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TrustHire.API.Migrations;

/// <inheritdoc />
public partial class _20261210121444_AddStructuredJobsAndRiskAnalyzer : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterColumn<int>(
            name: "JobId",
            table: "Reports",
            type: "int",
            nullable: true,
            oldClrType: typeof(int),
            oldType: "int");

        migrationBuilder.AddColumn<int>(
            name: "AnalysisId",
            table: "Reports",
            type: "int",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "ApplicationUrl",
            table: "Reports",
            type: "nvarchar(2048)",
            maxLength: 2048,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "CompanyName",
            table: "Reports",
            type: "nvarchar(150)",
            maxLength: 150,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "JobTitle",
            table: "Reports",
            type: "nvarchar(150)",
            maxLength: 150,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "RecruiterEmail",
            table: "Reports",
            type: "nvarchar(150)",
            maxLength: 150,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "SupportingEvidence",
            table: "Reports",
            type: "nvarchar(max)",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "Domain",
            table: "JobListings",
            type: "nvarchar(100)",
            maxLength: 100,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "ExperienceLevel",
            table: "JobListings",
            type: "nvarchar(120)",
            maxLength: 120,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "Location",
            table: "JobListings",
            type: "nvarchar(150)",
            maxLength: 150,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "Skills",
            table: "JobListings",
            type: "nvarchar(400)",
            maxLength: 400,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "Technologies",
            table: "JobListings",
            type: "nvarchar(300)",
            maxLength: 300,
            nullable: true);

        migrationBuilder.AlterColumn<int>(
            name: "JobId",
            table: "AnalysisResults",
            type: "int",
            nullable: true,
            oldClrType: typeof(int),
            oldType: "int");

        migrationBuilder.AddColumn<string>(
            name: "ApplicationUrl",
            table: "AnalysisResults",
            type: "nvarchar(2048)",
            maxLength: 2048,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "CompanyName",
            table: "AnalysisResults",
            type: "nvarchar(150)",
            maxLength: 150,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "JobTitle",
            table: "AnalysisResults",
            type: "nvarchar(150)",
            maxLength: 150,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "Recommendations",
            table: "AnalysisResults",
            type: "nvarchar(max)",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "RecruiterEmail",
            table: "AnalysisResults",
            type: "nvarchar(150)",
            maxLength: 150,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "RiskCategory",
            table: "AnalysisResults",
            type: "nvarchar(80)",
            maxLength: 80,
            nullable: true);

        migrationBuilder.AddColumn<int>(
            name: "StudentUserId",
            table: "AnalysisResults",
            type: "int",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "SubmittedDescription",
            table: "AnalysisResults",
            type: "nvarchar(max)",
            nullable: true);

        migrationBuilder.CreateIndex(
            name: "IX_Reports_AnalysisId",
            table: "Reports",
            column: "AnalysisId");

        migrationBuilder.CreateIndex(
            name: "IX_AnalysisResults_StudentUserId",
            table: "AnalysisResults",
            column: "StudentUserId");

        migrationBuilder.AddForeignKey(
            name: "FK_AnalysisResults_Users_StudentUserId",
            table: "AnalysisResults",
            column: "StudentUserId",
            principalTable: "Users",
            principalColumn: "UserId");

        migrationBuilder.AddForeignKey(
            name: "FK_Reports_AnalysisResults_AnalysisId",
            table: "Reports",
            column: "AnalysisId",
            principalTable: "AnalysisResults",
            principalColumn: "AnalysisId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_AnalysisResults_Users_StudentUserId",
            table: "AnalysisResults");

        migrationBuilder.DropForeignKey(
            name: "FK_Reports_AnalysisResults_AnalysisId",
            table: "Reports");

        migrationBuilder.DropIndex(
            name: "IX_Reports_AnalysisId",
            table: "Reports");

        migrationBuilder.DropIndex(
            name: "IX_AnalysisResults_StudentUserId",
            table: "AnalysisResults");

        migrationBuilder.DropColumn(
            name: "AnalysisId",
            table: "Reports");

        migrationBuilder.DropColumn(
            name: "ApplicationUrl",
            table: "Reports");

        migrationBuilder.DropColumn(
            name: "CompanyName",
            table: "Reports");

        migrationBuilder.DropColumn(
            name: "JobTitle",
            table: "Reports");

        migrationBuilder.DropColumn(
            name: "RecruiterEmail",
            table: "Reports");

        migrationBuilder.DropColumn(
            name: "SupportingEvidence",
            table: "Reports");

        migrationBuilder.DropColumn(
            name: "Domain",
            table: "JobListings");

        migrationBuilder.DropColumn(
            name: "ExperienceLevel",
            table: "JobListings");

        migrationBuilder.DropColumn(
            name: "Location",
            table: "JobListings");

        migrationBuilder.DropColumn(
            name: "Skills",
            table: "JobListings");

        migrationBuilder.DropColumn(
            name: "Technologies",
            table: "JobListings");

        migrationBuilder.DropColumn(
            name: "ApplicationUrl",
            table: "AnalysisResults");

        migrationBuilder.DropColumn(
            name: "CompanyName",
            table: "AnalysisResults");

        migrationBuilder.DropColumn(
            name: "JobTitle",
            table: "AnalysisResults");

        migrationBuilder.DropColumn(
            name: "Recommendations",
            table: "AnalysisResults");

        migrationBuilder.DropColumn(
            name: "RecruiterEmail",
            table: "AnalysisResults");

        migrationBuilder.DropColumn(
            name: "RiskCategory",
            table: "AnalysisResults");

        migrationBuilder.DropColumn(
            name: "StudentUserId",
            table: "AnalysisResults");

        migrationBuilder.DropColumn(
            name: "SubmittedDescription",
            table: "AnalysisResults");

        migrationBuilder.AlterColumn<int>(
            name: "JobId",
            table: "Reports",
            type: "int",
            nullable: false,
            defaultValue: 0,
            oldClrType: typeof(int),
            oldType: "int",
            oldNullable: true);

        migrationBuilder.AlterColumn<int>(
            name: "JobId",
            table: "AnalysisResults",
            type: "int",
            nullable: false,
            defaultValue: 0,
            oldClrType: typeof(int),
            oldType: "int",
            oldNullable: true);
    }
}
