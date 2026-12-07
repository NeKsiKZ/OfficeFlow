using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OfficeFlow.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddBilingualLocationAndServiceNames : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_AdditionalServices_Name",
                table: "AdditionalServices");

            // Locations were seeded in English — keep as NameEn / DescriptionEn.
            migrationBuilder.RenameColumn(
                name: "Name",
                table: "Locations",
                newName: "NameEn");

            migrationBuilder.RenameColumn(
                name: "Description",
                table: "Locations",
                newName: "DescriptionEn");

            migrationBuilder.AddColumn<string>(
                name: "NamePl",
                table: "Locations",
                type: "character varying(200)",
                maxLength: 200,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "DescriptionPl",
                table: "Locations",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.Sql(
                """
                UPDATE "Locations"
                SET "NamePl" = "NameEn"
                WHERE "NamePl" = '';

                UPDATE "Locations"
                SET "NamePl" = 'Kampus Główny',
                    "DescriptionPl" = 'Główny kampus OfficeFlow z piętrami wewnętrznymi i parkingiem zewnętrznym.'
                WHERE "Code" = 'MAIN';
                """);

            // Additional services were seeded in Polish — keep as NamePl / DescriptionPl.
            migrationBuilder.RenameColumn(
                name: "Name",
                table: "AdditionalServices",
                newName: "NamePl");

            migrationBuilder.RenameColumn(
                name: "Description",
                table: "AdditionalServices",
                newName: "DescriptionPl");

            migrationBuilder.AddColumn<string>(
                name: "NameEn",
                table: "AdditionalServices",
                type: "character varying(200)",
                maxLength: 200,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "DescriptionEn",
                table: "AdditionalServices",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.Sql(
                """
                UPDATE "AdditionalServices"
                SET "NameEn" = "NamePl"
                WHERE "NameEn" = '';

                UPDATE "AdditionalServices"
                SET "NameEn" = 'Underground parking',
                    "DescriptionEn" = 'Indoor parking bay. Monthly rate when attached to rooms.'
                WHERE "NamePl" = 'Parking podziemny';

                UPDATE "AdditionalServices"
                SET "NameEn" = 'Locker',
                    "DescriptionEn" = 'Personal locker. Monthly rate when attached to rooms.'
                WHERE "NamePl" = 'Szafka';

                UPDATE "AdditionalServices"
                SET "NameEn" = 'Media pack',
                    "DescriptionEn" = 'Printer, scanner, and premium Wi‑Fi. Monthly rate for rooms.'
                WHERE "NamePl" = 'Pakiet mediów';

                UPDATE "AdditionalServices"
                SET "NameEn" = 'Car wash',
                    "DescriptionEn" = 'One-time car wash with a parking reservation.'
                WHERE "NamePl" = 'Mycie pojazdu';
                """);

            migrationBuilder.CreateIndex(
                name: "IX_AdditionalServices_NameEn",
                table: "AdditionalServices",
                column: "NameEn");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_AdditionalServices_NameEn",
                table: "AdditionalServices");

            migrationBuilder.DropColumn(
                name: "DescriptionPl",
                table: "Locations");

            migrationBuilder.DropColumn(
                name: "NamePl",
                table: "Locations");

            migrationBuilder.DropColumn(
                name: "DescriptionEn",
                table: "AdditionalServices");

            migrationBuilder.DropColumn(
                name: "NameEn",
                table: "AdditionalServices");

            migrationBuilder.RenameColumn(
                name: "NameEn",
                table: "Locations",
                newName: "Name");

            migrationBuilder.RenameColumn(
                name: "DescriptionEn",
                table: "Locations",
                newName: "Description");

            migrationBuilder.RenameColumn(
                name: "NamePl",
                table: "AdditionalServices",
                newName: "Name");

            migrationBuilder.RenameColumn(
                name: "DescriptionPl",
                table: "AdditionalServices",
                newName: "Description");

            migrationBuilder.CreateIndex(
                name: "IX_AdditionalServices_Name",
                table: "AdditionalServices",
                column: "Name");
        }
    }
}
