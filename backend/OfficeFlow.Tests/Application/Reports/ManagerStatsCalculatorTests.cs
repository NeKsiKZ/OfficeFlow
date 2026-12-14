using FluentAssertions;
using OfficeFlow.Application.Reports;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Enums;
using OfficeFlow.Domain.ValueObjects;
using OfficeFlow.Tests.Common;

namespace OfficeFlow.Tests.Application.Reports;

public sealed class ManagerStatsCalculatorTests
{
    [Fact]
    public void Calculate_SplitsRevenueByLifecycleAndOccupancy()
    {
        var now = new DateTime(2026, 10, 17, 12, 0, 0, DateTimeKind.Utc);

        var deskA = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId);
        var deskB = new Desk("Desk B", "D-B", new Money(40m), TestIds.LocationId);
        var room = new Room("Room 1", "R-1", new Money(3000m), 20m, 4, TestIds.LocationId);

        var tenant = new Tenant("Jan", "Kowalski", "jan@officeflow.local");

        var pending = new Reservation(
            tenant,
            deskA,
            new DateRange(now.AddDays(2), now.AddDays(2).AddHours(2)),
            clockUtc: now);

        var confirmedActive = new Reservation(
            tenant,
            deskB,
            new DateRange(now.AddHours(-1), now.AddHours(3)),
            clockUtc: now.AddHours(-2));
        confirmedActive.Confirm();

        var completed = new Reservation(
            tenant,
            deskA,
            new DateRange(now.AddDays(-3), now.AddDays(-3).AddHours(2)),
            clockUtc: now.AddDays(-4));
        completed.Confirm();
        completed.TryCompleteIfDue(now).Should().BeTrue();

        var cancelled = new Reservation(
            tenant,
            room,
            DateRange.ForCalendarMonths(
                new DateTime(2026, 11, 1, 0, 0, 0, DateTimeKind.Utc),
                1),
            clockUtc: now);
        cancelled.Cancel();

        var all = new[] { pending, confirmedActive, completed, cancelled };
        var stats = ManagerStatsCalculator.Calculate(
            all,
            all,
            [deskA, deskB, room],
            now,
            fromUtc: null,
            toUtc: null);

        stats.Currency.Should().Be("PLN");
        stats.Revenue.PipelineAmount.Should().Be(100m);
        stats.Revenue.RealizedAmount.Should().Be(100m);
        stats.Revenue.RecognizedAmount.Should().Be(260m);
        stats.Revenue.CancelledAmount.Should().Be(3000m);
        stats.Revenue.AverageBookingAmount.Should().Be(130m);

        stats.Counts.Total.Should().Be(4);
        stats.Counts.Pending.Should().Be(1);
        stats.Counts.Confirmed.Should().Be(1);
        stats.Counts.Completed.Should().Be(1);
        stats.Counts.Cancelled.Should().Be(1);

        stats.Occupancy.ActiveSpaces.Should().Be(3);
        stats.Occupancy.CurrentlyOccupiedSpaces.Should().Be(1);
        stats.Occupancy.OccupancyPercent.Should().Be(33.3m);

        stats.BySpaceType.Should().ContainSingle(row =>
            row.SpaceType == nameof(SpaceType.Desk) &&
            row.ReservationCount == 2 &&
            row.RecognizedAmount == 260m);

        stats.MonthlyRevenue.Should().NotBeEmpty();
        stats.ChartGranularity.Should().Be("month");
    }

    [Fact]
    public void Calculate_BoundedRange_BuildsDailySeries()
    {
        var now = new DateTime(2026, 10, 17, 12, 0, 0, DateTimeKind.Utc);
        var from = new DateTime(2026, 10, 10, 0, 0, 0, DateTimeKind.Utc);
        var to = new DateTime(2026, 10, 12, 23, 59, 59, DateTimeKind.Utc);

        var desk = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId);
        var tenant = new Tenant("Jan", "Kowalski", "jan@officeflow.local");

        var day10 = new Reservation(
            tenant,
            desk,
            new DateRange(
                new DateTime(2026, 10, 10, 9, 0, 0, DateTimeKind.Utc),
                new DateTime(2026, 10, 10, 11, 0, 0, DateTimeKind.Utc)),
            clockUtc: new DateTime(2026, 10, 9, 0, 0, 0, DateTimeKind.Utc));
        day10.Confirm();
        day10.TryCompleteIfDue(now).Should().BeTrue();

        var day12 = new Reservation(
            tenant,
            desk,
            new DateRange(
                new DateTime(2026, 10, 12, 9, 0, 0, DateTimeKind.Utc),
                new DateTime(2026, 10, 12, 11, 0, 0, DateTimeKind.Utc)),
            clockUtc: new DateTime(2026, 10, 11, 0, 0, 0, DateTimeKind.Utc));
        day12.Confirm();
        day12.TryCompleteIfDue(now).Should().BeTrue();

        var stats = ManagerStatsCalculator.Calculate(
            [day10, day12],
            [day10, day12],
            [desk],
            now,
            from,
            to);

        stats.ChartGranularity.Should().Be("day");
        stats.MonthlyRevenue.Should().HaveCount(3);
        stats.MonthlyRevenue[0].Label.Should().Be("2026-10-10");
        stats.MonthlyRevenue[0].RecognizedAmount.Should().Be(100m);
        stats.MonthlyRevenue[1].Label.Should().Be("2026-10-11");
        stats.MonthlyRevenue[1].RecognizedAmount.Should().Be(0m);
        stats.MonthlyRevenue[2].Label.Should().Be("2026-10-12");
        stats.MonthlyRevenue[2].RecognizedAmount.Should().Be(100m);
    }

    [Fact]
    public void Calculate_LongBoundedRange_BuildsMonthlySeries()
    {
        var now = new DateTime(2026, 12, 14, 12, 0, 0, DateTimeKind.Utc);
        var from = new DateTime(2026, 7, 1, 0, 0, 0, DateTimeKind.Utc);
        var to = new DateTime(2026, 12, 11, 23, 59, 59, DateTimeKind.Utc);

        var desk = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId);
        var tenant = new Tenant("Jan", "Kowalski", "jan@officeflow.local");

        var july = new Reservation(
            tenant,
            desk,
            new DateRange(
                new DateTime(2026, 7, 10, 9, 0, 0, DateTimeKind.Utc),
                new DateTime(2026, 7, 10, 11, 0, 0, DateTimeKind.Utc)),
            clockUtc: new DateTime(2026, 7, 9, 0, 0, 0, DateTimeKind.Utc));
        july.Confirm();
        july.TryCompleteIfDue(now).Should().BeTrue();

        var stats = ManagerStatsCalculator.Calculate(
            [july],
            [july],
            [desk],
            now,
            from,
            to);

        stats.ChartGranularity.Should().Be("month");
        stats.MonthlyRevenue.Should().HaveCount(6);
        stats.MonthlyRevenue[0].Label.Should().Be("2026-07");
        stats.MonthlyRevenue[0].RecognizedAmount.Should().Be(100m);
        stats.MonthlyRevenue[^1].Label.Should().Be("2026-12");
    }

    [Fact]
    public void Calculate_UnboundedRange_BuildsTwentyFourMonthSeries()
    {
        var now = new DateTime(2026, 12, 14, 12, 0, 0, DateTimeKind.Utc);
        var desk = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId);

        var stats = ManagerStatsCalculator.Calculate(
            [],
            [],
            [desk],
            now,
            fromUtc: null,
            toUtc: null);

        stats.ChartGranularity.Should().Be("month");
        stats.MonthlyRevenue.Should().HaveCount(ManagerStatsLimits.MaxRangeMonths);
        stats.MonthlyRevenue[0].Label.Should().Be("2025-01");
        stats.MonthlyRevenue[^1].Label.Should().Be("2026-12");
    }

    [Fact]
    public void Calculate_PendingCountUsesLiveQueue_EvenWhenOutsideRevenuePeriod()
    {
        var now = new DateTime(2026, 10, 17, 12, 0, 0, DateTimeKind.Utc);
        var periodStart = new DateTime(2026, 10, 1, 0, 0, 0, DateTimeKind.Utc);
        var periodEnd = new DateTime(2026, 10, 31, 23, 59, 59, DateTimeKind.Utc);

        var desk = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId);
        var tenant = new Tenant("Jan", "Kowalski", "jan@officeflow.local");

        var pendingNextMonth = new Reservation(
            tenant,
            desk,
            new DateRange(
                new DateTime(2026, 11, 5, 9, 0, 0, DateTimeKind.Utc),
                new DateTime(2026, 11, 5, 11, 0, 0, DateTimeKind.Utc)),
            clockUtc: now);

        var completedInOctober = new Reservation(
            tenant,
            desk,
            new DateRange(
                new DateTime(2026, 10, 5, 9, 0, 0, DateTimeKind.Utc),
                new DateTime(2026, 10, 5, 11, 0, 0, DateTimeKind.Utc)),
            clockUtc: new DateTime(2026, 10, 4, 0, 0, 0, DateTimeKind.Utc));
        completedInOctober.Confirm();
        completedInOctober.TryCompleteIfDue(now).Should().BeTrue();

        var stats = ManagerStatsCalculator.Calculate(
            periodReservations: [completedInOctober],
            liveReservations: [pendingNextMonth, completedInOctober],
            spaces: [desk],
            generatedAtUtc: now,
            fromUtc: periodStart,
            toUtc: periodEnd);

        stats.Counts.Pending.Should().Be(1);
        stats.Revenue.RecognizedAmount.Should().Be(100m);
        stats.Revenue.PipelineAmount.Should().Be(0m);
    }
}
