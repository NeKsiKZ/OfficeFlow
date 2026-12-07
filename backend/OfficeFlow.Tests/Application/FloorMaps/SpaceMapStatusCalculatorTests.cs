using FluentAssertions;
using OfficeFlow.Application.FloorMaps;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Enums;
using OfficeFlow.Domain.ValueObjects;
using OfficeFlow.Tests.Common;

namespace OfficeFlow.Tests.Application.FloorMaps;

public sealed class SpaceMapStatusCalculatorTests
{
    private readonly DateTime _now = new(2026, 10, 17, 12, 0, 0, DateTimeKind.Utc);

    [Fact]
    public void Resolve_NoReservations_ReturnsAvailable()
    {
        var desk = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId);

        var status = SpaceMapStatusCalculator.Resolve(desk.Id, []);

        status.Should().Be(SpaceMapAvailabilityStatus.Available);
    }

    [Fact]
    public void Resolve_PendingOnly_ReturnsPending()
    {
        var desk = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId);
        var tenant = new Tenant("Jan", "Kowalski", "jan@officeflow.local");
        var pending = new Reservation(
            tenant,
            desk,
            new DateRange(_now, _now.AddHours(2)),
            clockUtc: _now.AddHours(-1));

        var status = SpaceMapStatusCalculator.Resolve(desk.Id, [pending]);

        status.Should().Be(SpaceMapAvailabilityStatus.Pending);
    }

    [Fact]
    public void Resolve_Confirmed_ReturnsOccupied()
    {
        var desk = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId);
        var tenant = new Tenant("Jan", "Kowalski", "jan@officeflow.local");
        var confirmed = new Reservation(
            tenant,
            desk,
            new DateRange(_now, _now.AddHours(2)),
            clockUtc: _now.AddHours(-1));
        confirmed.Confirm();

        var status = SpaceMapStatusCalculator.Resolve(desk.Id, [confirmed]);

        status.Should().Be(SpaceMapAvailabilityStatus.Occupied);
    }

    [Fact]
    public void Resolve_ConfirmedAndPending_PrefersOccupied()
    {
        var desk = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId);
        var tenant = new Tenant("Jan", "Kowalski", "jan@officeflow.local");

        var pending = new Reservation(
            tenant,
            desk,
            new DateRange(_now.AddHours(3), _now.AddHours(5)),
            clockUtc: _now);
        var confirmed = new Reservation(
            tenant,
            desk,
            new DateRange(_now, _now.AddHours(2)),
            clockUtc: _now.AddHours(-1));
        confirmed.Confirm();

        var status = SpaceMapStatusCalculator.Resolve(desk.Id, [pending, confirmed]);

        status.Should().Be(SpaceMapAvailabilityStatus.Occupied);
    }

    [Fact]
    public void Resolve_IgnoresOtherSpaces()
    {
        var deskA = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId);
        var deskB = new Desk("Desk B", "D-B", new Money(40m), TestIds.LocationId);
        var tenant = new Tenant("Jan", "Kowalski", "jan@officeflow.local");
        var confirmedOnB = new Reservation(
            tenant,
            deskB,
            new DateRange(_now, _now.AddHours(2)),
            clockUtc: _now.AddHours(-1));
        confirmedOnB.Confirm();

        var status = SpaceMapStatusCalculator.Resolve(deskA.Id, [confirmedOnB]);

        status.Should().Be(SpaceMapAvailabilityStatus.Available);
    }
}
