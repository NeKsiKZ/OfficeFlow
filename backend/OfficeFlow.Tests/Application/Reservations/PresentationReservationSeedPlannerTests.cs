using FluentAssertions;
using OfficeFlow.Application.Reservations;

namespace OfficeFlow.Tests.Application.Reservations;

public sealed class PresentationReservationSeedPlannerTests
{
    [Theory]
    [InlineData("INDO")]
    [InlineData("THAI")]
    [InlineData("CHINA")]
    [InlineData("BRAZI")]
    [InlineData("JAPAN")]
    [InlineData("ANDOR")]
    public void ResolveReservationCount_IsWithinInclusiveRange(string code)
    {
        var count = PresentationReservationSeedPlanner.ResolveReservationCount(code);

        count.Should().BeInRange(
            PresentationReservationSeedPlanner.MinReservationsPerLocation,
            PresentationReservationSeedPlanner.MaxReservationsPerLocation);
    }

    [Fact]
    public void ResolveReservationCount_SameCode_IsDeterministic()
    {
        var first = PresentationReservationSeedPlanner.ResolveReservationCount("INDO");
        var second = PresentationReservationSeedPlanner.ResolveReservationCount("INDO");

        first.Should().Be(second);
    }

    [Fact]
    public void EligibleRoomMonthStarts_AllEndOnOrBeforeOccupancyFree()
    {
        foreach (var start in PresentationReservationSeedPlanner.EligibleRoomMonthStarts())
        {
            var end = start.AddMonths(1);
            PresentationReservationSeedPlanner
                .PeriodEndsBeforeOccupancyFree(end)
                .Should()
                .BeTrue($"room month {start:yyyy-MM} ends {end:u}");
        }
    }

    [Fact]
    public void OccupancyFreeFrom_IsDayAfterHistoryLastDay()
    {
        PresentationReservationSeedPlanner.OccupancyFreeFromUtc.Should().Be(
            PresentationReservationSeedPlanner.HistoryLastDayUtc.Date.AddDays(1));
    }

    [Fact]
    public void HistoryWindow_StartsMid2025()
    {
        PresentationReservationSeedPlanner.HistoryFromUtc.Should().Be(
            new DateTime(2025, 7, 1, 0, 0, 0, DateTimeKind.Utc));
    }
}
