using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OfficeFlow.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddLocations : Migration
    {
        private static readonly Guid DefaultLocationId =
            Guid.Parse("a1111111-1111-1111-1111-111111111111");

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Spaces_FloorNumber",
                table: "Spaces");

            migrationBuilder.DropIndex(
                name: "IX_FloorPlans_FloorNumber",
                table: "FloorPlans");

            migrationBuilder.CreateTable(
                name: "Locations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Address = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    Description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Locations", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Locations_Code",
                table: "Locations",
                column: "Code",
                unique: true);

            migrationBuilder.Sql($"""
                INSERT INTO "Locations" ("Id", "Name", "Code", "Address", "Description", "IsActive", "CreatedAtUtc")
                VALUES (
                    '{DefaultLocationId}',
                    'Main Campus',
                    'MAIN',
                    'Warsaw Business Park',
                    'Primary OfficeFlow campus with indoor floors and outdoor parking.',
                    TRUE,
                    TIMESTAMPTZ '2026-01-01 00:00:00+00'
                );
                """);

            migrationBuilder.AddColumn<Guid>(
                name: "LocationId",
                table: "Spaces",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "LocationId",
                table: "FloorPlans",
                type: "uuid",
                nullable: true);

            migrationBuilder.Sql($"""
                UPDATE "Spaces" SET "LocationId" = '{DefaultLocationId}' WHERE "LocationId" IS NULL;
                UPDATE "FloorPlans" SET "LocationId" = '{DefaultLocationId}' WHERE "LocationId" IS NULL;
                """);

            migrationBuilder.AlterColumn<Guid>(
                name: "LocationId",
                table: "Spaces",
                type: "uuid",
                nullable: false,
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.AlterColumn<Guid>(
                name: "LocationId",
                table: "FloorPlans",
                type: "uuid",
                nullable: false,
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Spaces_LocationId",
                table: "Spaces",
                column: "LocationId");

            migrationBuilder.CreateIndex(
                name: "IX_Spaces_LocationId_FloorNumber",
                table: "Spaces",
                columns: new[] { "LocationId", "FloorNumber" });

            migrationBuilder.CreateIndex(
                name: "IX_FloorPlans_LocationId_FloorNumber",
                table: "FloorPlans",
                columns: new[] { "LocationId", "FloorNumber" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_FloorPlans_Locations_LocationId",
                table: "FloorPlans",
                column: "LocationId",
                principalTable: "Locations",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Spaces_Locations_LocationId",
                table: "Spaces",
                column: "LocationId",
                principalTable: "Locations",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_FloorPlans_Locations_LocationId",
                table: "FloorPlans");

            migrationBuilder.DropForeignKey(
                name: "FK_Spaces_Locations_LocationId",
                table: "Spaces");

            migrationBuilder.DropTable(
                name: "Locations");

            migrationBuilder.DropIndex(
                name: "IX_Spaces_LocationId",
                table: "Spaces");

            migrationBuilder.DropIndex(
                name: "IX_Spaces_LocationId_FloorNumber",
                table: "Spaces");

            migrationBuilder.DropIndex(
                name: "IX_FloorPlans_LocationId_FloorNumber",
                table: "FloorPlans");

            migrationBuilder.DropColumn(
                name: "LocationId",
                table: "Spaces");

            migrationBuilder.DropColumn(
                name: "LocationId",
                table: "FloorPlans");

            migrationBuilder.CreateIndex(
                name: "IX_Spaces_FloorNumber",
                table: "Spaces",
                column: "FloorNumber");

            migrationBuilder.CreateIndex(
                name: "IX_FloorPlans_FloorNumber",
                table: "FloorPlans",
                column: "FloorNumber",
                unique: true);
        }
    }
}
