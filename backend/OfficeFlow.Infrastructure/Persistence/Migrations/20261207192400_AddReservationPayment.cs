using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OfficeFlow.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddReservationPayment : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "PaidAtUtc",
                table: "Reservations",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "PaymentDueAtUtc",
                table: "Reservations",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc));

            migrationBuilder.AddColumn<int>(
                name: "PaymentStatus",
                table: "Reservations",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            // Existing rows predate payment: treat as already paid so they are not auto-cancelled.
            migrationBuilder.Sql(
                """
                UPDATE "Reservations"
                SET "PaymentStatus" = 2,
                    "PaymentDueAtUtc" = "CreatedAtUtc",
                    "PaidAtUtc" = "CreatedAtUtc";
                """);

            migrationBuilder.CreateIndex(
                name: "IX_Reservations_PaymentStatus_PaymentDueAtUtc",
                table: "Reservations",
                columns: new[] { "PaymentStatus", "PaymentDueAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Reservations_PaymentStatus_PaymentDueAtUtc",
                table: "Reservations");

            migrationBuilder.DropColumn(
                name: "PaidAtUtc",
                table: "Reservations");

            migrationBuilder.DropColumn(
                name: "PaymentDueAtUtc",
                table: "Reservations");

            migrationBuilder.DropColumn(
                name: "PaymentStatus",
                table: "Reservations");
        }
    }
}
