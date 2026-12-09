using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TrustHire.API.Migrations;

public partial class _20261208125336_ConfigureSalaryPrecision : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // Database already has Salary as decimal(12,2).
        // No schema change is required.
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // No schema change to reverse.
    }
}