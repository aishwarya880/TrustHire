using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TrustHire.API.Migrations;

/// <inheritdoc />
public partial class _20261209103819_AddUserAccountStatus : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<bool>(
            name: "IsActive",
            table: "Users",
            type: "bit",
            nullable: false,
            defaultValue: true);

        migrationBuilder.AddColumn<int>(
            name: "TokenVersion",
            table: "Users",
            type: "int",
            nullable: false,
            defaultValue: 0);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "IsActive",
            table: "Users");

        migrationBuilder.DropColumn(
            name: "TokenVersion",
            table: "Users");
    }
}
