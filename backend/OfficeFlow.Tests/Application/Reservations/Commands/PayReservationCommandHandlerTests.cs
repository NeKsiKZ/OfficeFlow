using FluentAssertions;
using Moq;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Common.Security;
using OfficeFlow.Application.Reservations.Commands.PayReservation;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Enums;
using OfficeFlow.Domain.Exceptions;
using OfficeFlow.Domain.ValueObjects;
using OfficeFlow.Tests.Common;

namespace OfficeFlow.Tests.Application.Reservations.Commands;

public sealed class PayReservationCommandHandlerTests
{
    private readonly Mock<IReservationRepository> _reservationRepository = new();
    private readonly Mock<ISpaceRepository> _spaceRepository = new();
    private readonly Mock<IPaymentGateway> _paymentGateway = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();

    private PayReservationCommandHandler CreateHandler() =>
        new(
            _reservationRepository.Object,
            _spaceRepository.Object,
            _paymentGateway.Object,
            _unitOfWork.Object);

    public PayReservationCommandHandlerTests()
    {
        _paymentGateway
            .Setup(gateway => gateway.ChargeAsync(
                It.IsAny<PaymentChargeRequest>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PaymentChargeResult(Succeeded: true));

        _unitOfWork
            .Setup(unitOfWork => unitOfWork.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(1);
    }

    [Fact]
    public async Task Handle_WhenOwnerTenant_MarksReservationPaid()
    {
        var reservation = CreatePendingReservation(DateTime.UtcNow);
        var desk = new Desk("Desk 1", "DESK-1", new Money(25m), TestIds.LocationId);

        _reservationRepository
            .Setup(repository => repository.GetTrackedByIdAsync(reservation.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(reservation);

        _spaceRepository
            .Setup(repository => repository.GetByIdAsync(reservation.SpaceId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(desk);

        var handler = CreateHandler();

        var result = await handler.Handle(
            new PayReservationCommand(reservation.Id, Roles.Tenant, reservation.TenantId),
            CancellationToken.None);

        reservation.PaymentStatus.Should().Be(PaymentStatus.Paid);
        reservation.PaidAtUtc.Should().NotBeNull();
        result.PaymentStatus.Should().Be(PaymentStatus.Paid);
        _unitOfWork.Verify(
            unitOfWork => unitOfWork.SaveChangesAsync(It.IsAny<CancellationToken>()),
            Times.Once);
        _paymentGateway.Verify(
            gateway => gateway.ChargeAsync(
                It.Is<PaymentChargeRequest>(request =>
                    request.ReservationId == reservation.Id &&
                    request.Amount == reservation.TotalCost.Amount),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Handle_WhenTenantPaysForeignReservation_ThrowsUnauthorizedAccessException()
    {
        var reservation = CreatePendingReservation(DateTime.UtcNow);

        _reservationRepository
            .Setup(repository => repository.GetTrackedByIdAsync(reservation.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(reservation);

        var handler = CreateHandler();
        var act = async () => await handler.Handle(
            new PayReservationCommand(reservation.Id, Roles.Tenant, Guid.NewGuid()),
            CancellationToken.None);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
        reservation.PaymentStatus.Should().Be(PaymentStatus.Unpaid);
        _unitOfWork.Verify(
            unitOfWork => unitOfWork.SaveChangesAsync(It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Handle_WhenPaymentWindowExpired_ThrowsDomainException()
    {
        // MarkPaid uses DateTime.UtcNow in the handler — create outside the 15-minute window.
        var reservation = CreatePendingReservation(DateTime.UtcNow.AddHours(-2));

        _reservationRepository
            .Setup(repository => repository.GetTrackedByIdAsync(reservation.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(reservation);

        var handler = CreateHandler();
        var act = async () => await handler.Handle(
            new PayReservationCommand(reservation.Id, Roles.Manager, null),
            CancellationToken.None);

        await act.Should().ThrowAsync<DomainException>().WithMessage("*expired*");
        reservation.PaymentStatus.Should().Be(PaymentStatus.Unpaid);
        _unitOfWork.Verify(
            unitOfWork => unitOfWork.SaveChangesAsync(It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Handle_WhenGatewayDeclines_ThrowsDomainException()
    {
        var reservation = CreatePendingReservation(DateTime.UtcNow);

        _reservationRepository
            .Setup(repository => repository.GetTrackedByIdAsync(reservation.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(reservation);

        _paymentGateway
            .Setup(gateway => gateway.ChargeAsync(
                It.IsAny<PaymentChargeRequest>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PaymentChargeResult(false, "Card declined"));

        var handler = CreateHandler();
        var act = async () => await handler.Handle(
            new PayReservationCommand(reservation.Id, Roles.Manager, null),
            CancellationToken.None);

        await act.Should().ThrowAsync<DomainException>().WithMessage("*Card declined*");
        reservation.PaymentStatus.Should().Be(PaymentStatus.Unpaid);
    }

    private static Reservation CreatePendingReservation(DateTime clockUtc)
    {
        var tenant = new Tenant("Jan", "Kowalski", "jan.kowalski@officeflow.local");
        var desk = new Desk("Biurko A1", "DESK-A1", new Money(25m), TestIds.LocationId);
        var start = clockUtc.AddDays(1);
        start = new DateTime(start.Year, start.Month, start.Day, start.Hour, 0, 0, DateTimeKind.Utc);
        var period = new DateRange(start, start.AddHours(2));
        return new Reservation(tenant, desk, period, clockUtc: clockUtc);
    }
}
