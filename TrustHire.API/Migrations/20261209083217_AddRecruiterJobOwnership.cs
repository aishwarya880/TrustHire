using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TrustHire.API.Migrations;

/// <inheritdoc />
public partial class _20261209083217_AddRecruiterJobOwnership : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterColumn<int>(
            name: "UserId",
            table: "JobListings",
            type: "int",
            nullable: true,
            oldClrType: typeof(int),
            oldType: "int");

        migrationBuilder.AddColumn<int>(
            name: "RecruiterUserId",
            table: "JobListings",
            type: "int",
            nullable: true);

        migrationBuilder.CreateIndex(
            name: "IX_JobListings_RecruiterUserId",
            table: "JobListings",
            column: "RecruiterUserId");

        migrationBuilder.AddForeignKey(
            name: "FK_JobListings_Users_RecruiterUserId",
            table: "JobListings",
            column: "RecruiterUserId",
            principalTable: "Users",
            principalColumn: "UserId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql(
            "IF EXISTS (SELECT 1 FROM [dbo].[JobListings] " +
            "WHERE [RecruiterUserId] IS NOT NULL OR [UserId] IS NULL) " +
            "THROW 51000, 'Rollback blocked because recruiter-owned jobs or null Student UserIds exist.', 1;");

        migrationBuilder.DropForeignKey(
            name: "FK_JobListings_Users_RecruiterUserId",
            table: "JobListings");

        migrationBuilder.DropIndex(
            name: "IX_JobListings_RecruiterUserId",
            table: "JobListings");

        migrationBuilder.DropColumn(
            name: "RecruiterUserId",
            table: "JobListings");

        migrationBuilder.AlterColumn<int>(
            name: "UserId",
            table: "JobListings",
            type: "int",
            nullable: false,
            oldClrType: typeof(int),
            oldType: "int",
            oldNullable: true);
    }
}
