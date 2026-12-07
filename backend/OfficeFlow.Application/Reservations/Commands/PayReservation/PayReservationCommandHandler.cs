using MediatR;
using OfficeFlow.Application.Common.Exceptions;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Common.Security;
using OfficeFlow.Application.Reservations.Dtos;
using OfficeFlow.Application.Reservations.Mappings;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Application.Reservations.Commands.PayReservation;

public sealed class PayReservationCommandHandler
    : IRequestHandler<PayReservationCommand, ReservationDto>
{
    private readonly IReservationRepository _reservationRepository;
    private readonly ISpaceRepository _spaceRepository;
    private readonly IPaymentGateway _paymentGateway;
    private readonly IUnitOfWork _unitOfWork;

    public PayReservationCommandHandler(
        IReservationRepository reservationRepository,
        ISpaceRepository spaceRepository,
        IPaymentGateway paymentGateway,
        IUnitOfWork unitOfWork)
    {
        _reservationRepository = reservationRepository;
        _spaceRepository = spaceRepository;
        _paymentGateway = paymentGateway;
        _unitOfWork = unitOfWork;
    }

    public async Task<ReservationDto> Handle(
        PayReservationCommand request,
        CancellationToken cancellationToken)
    {
        var reservation = await _reservationRepository.GetTrackedByIdAsync(request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Reservation), request.Id);

        EnsureAuthorized(request, reservation);

        var charge = await _paymentGateway.ChargeAsync(
            new PaymentChargeRequest(
                reservation.Id,
                reservation.TotalCost.Amount,
                reservation.TotalCost.Currency),
            cancellationToken);

        if (!charge.Succeeded)
        {
            throw new DomainException(
                charge.FailureReason ?? "Payment gateway declined the charge.");
        }

        reservation.MarkPaid(DateTime.UtcNow);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var space = await _spaceRepository.GetByIdAsync(reservation.SpaceId, cancellationToken);
        return reservation.ToDto(space?.Name);
    }

    private static void EnsureAuthorized(PayReservationCommand request, Reservation reservation)
    {
        if (request.ActorRole == Roles.Tenant)
        {
            if (request.ActorTenantId is null || reservation.TenantId != request.ActorTenantId)
            {
                throw new UnauthorizedAccessException(
                    "Tenants can only pay for their own reservations.");
            }

            return;
        }

        if (request.ActorRole != Roles.Manager)
        {
            throw new DomainException("Only Manager or Tenant can pay for a reservation.");
        }
    }
}
