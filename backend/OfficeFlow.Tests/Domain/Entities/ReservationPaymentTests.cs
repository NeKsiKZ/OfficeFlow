using FluentAssertions;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Enums;
using OfficeFlow.Domain.Exceptions;
using OfficeFlow.Domain.ValueObjects;
using OfficeFlow.Tests.Common;

namespace OfficeFlow.Tests.Domain.Entities;

public sealed class ReservationPaymentTests
{
    private static readonly DateTime Clock =
        new(2026, 10, 17, 12, 0, 0, DateTimeKind.Utc);

    [Fact]
    public void Create_Desk_SetsUnpaidWith15MinuteWindow()
    {
        var reservation = CreateDeskReservation(Clock);

        reservation.PaymentStatus.Should().Be(PaymentStatus.Unpaid);
        reservation.PaymentDueAtUtc.Should().Be(Clock.AddMinutes(15));
        reservation.PaidAtUtc.Should().BeNull();
    }

    [Fact]
    public void Create_Parking_SetsUnpaidWith15MinuteWindow()
    {
        var tenant = new Tenant("Jan", "Kowalski", "jan@officeflow.local");
        var parking = new ParkingSpace("P1", "PARK-1", "A-01", new Money(10m), TestIds.LocationId);
        var period = new DateRange(Clock.AddHours(1), Clock.AddHours(3));

        var reservation = new Reservation(tenant, parking, period, clockUtc: Clock);

        reservation.PaymentDueAtUtc.Should().Be(Clock.AddMinutes(15));
    }

    [Fact]
    public void Create_Room_SetsUnpaidWith24HourWindow()
    {
        var reservation = CreateRoomReservation(Clock);

        reservation.PaymentStatus.Should().Be(PaymentStatus.Unpaid);
        reservation.PaymentDueAtUtc.Should().Be(Clock.AddHours(24));
    }

    [Fact]
    public void PaymentWindowRules_GetWindow_MatchesSpaceTypes()
    {
        PaymentWindowRules.GetWindow(SpaceType.Room).Should().Be(TimeSpan.FromHours(24));
        PaymentWindowRules.GetWindow(SpaceType.Desk).Should().Be(TimeSpan.FromMinutes(15));
        PaymentWindowRules.GetWindow(SpaceType.ParkingSpace).Should().Be(TimeSpan.FromMinutes(15));
    }

    [Fact]
    public void MarkPaid_WithinWindow_SetsPaidStatusAndTimestamp()
    {
        var reservation = CreateDeskReservation(Clock);

        reservation.MarkPaid(Clock.AddMinutes(5));

        reservation.PaymentStatus.Should().Be(PaymentStatus.Paid);
        reservation.PaidAtUtc.Should().Be(Clock.AddMinutes(5));
    }

    [Fact]
    public void MarkPaid_WhenAlreadyPaid_Throws()
    {
        var reservation = CreateDeskReservation(Clock);
        reservation.MarkPaid(Clock);

        var act = () => reservation.MarkPaid(Clock.AddMinutes(1));

        act.Should().Throw<DomainException>().WithMessage("*already paid*");
    }

    [Fact]
    public void MarkPaid_AfterDue_Throws()
    {
        var reservation = CreateDeskReservation(Clock);

        var act = () => reservation.MarkPaid(Clock.AddMinutes(16));

        act.Should().Throw<DomainException>().WithMessage("*expired*");
    }

    [Fact]
    public void MarkPaid_WhenCancelled_Throws()
    {
        var reservation = CreateDeskReservation(Clock);
        reservation.Cancel();

        var act = () => reservation.MarkPaid(Clock);

        act.Should().Throw<DomainException>().WithMessage("*Cancelled*");
    }

    [Fact]
    public void TryCancelIfPaymentOverdue_WhenPastDue_CancelsReservation()
    {
        var reservation = CreateDeskReservation(Clock);

        var cancelled = reservation.TryCancelIfPaymentOverdue(Clock.AddMinutes(16));

        cancelled.Should().BeTrue();
        reservation.Status.Should().Be(ReservationStatus.Cancelled);
        reservation.PaymentStatus.Should().Be(PaymentStatus.Unpaid);
    }

    [Fact]
    public void TryCancelIfPaymentOverdue_WhenStillWithinWindow_DoesNothing()
    {
        var reservation = CreateDeskReservation(Clock);

        var cancelled = reservation.TryCancelIfPaymentOverdue(Clock.AddMinutes(10));

        cancelled.Should().BeFalse();
        reservation.Status.Should().Be(ReservationStatus.Pending);
    }

    [Fact]
    public void TryCancelIfPaymentOverdue_WhenAlreadyPaid_DoesNothing()
    {
        var reservation = CreateDeskReservation(Clock);
        reservation.MarkPaid(Clock);

        var cancelled = reservation.TryCancelIfPaymentOverdue(Clock.AddHours(1));

        cancelled.Should().BeFalse();
        reservation.Status.Should().Be(ReservationStatus.Pending);
        reservation.PaymentStatus.Should().Be(PaymentStatus.Paid);
    }

    private static Reservation CreateDeskReservation(DateTime clockUtc)
    {
        var tenant = new Tenant("Anna", "Nowak", "anna@officeflow.local");
        var desk = new Desk("Desk 1", "DESK-1", new Money(25m), TestIds.LocationId);
        var period = new DateRange(clockUtc.AddHours(1), clockUtc.AddHours(3));
        return new Reservation(tenant, desk, period, clockUtc: clockUtc);
    }

    private static Reservation CreateRoomReservation(DateTime clockUtc)
    {
        var tenant = new Tenant("Anna", "Nowak", "anna@officeflow.local");
        var room = new Room("Room 1", "ROOM-1", new Money(2000m), 20m, 4, TestIds.LocationId);
        var start = new DateTime(clockUtc.Year, clockUtc.Month, clockUtc.Day, 0, 0, 0, DateTimeKind.Utc)
            .AddDays(1);
        var period = DateRange.ForCalendarMonths(start, 1);
        return new Reservation(tenant, room, period, clockUtc: clockUtc);
    }
}
