using MediatR;
using OfficeFlow.Application.Reservations.Dtos;

namespace OfficeFlow.Application.Reservations.Commands.PayReservation;

public sealed record PayReservationCommand(
    Guid Id,
    string ActorRole,
    Guid? ActorTenantId) : IRequest<ReservationDto>;
