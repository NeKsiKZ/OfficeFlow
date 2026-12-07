using OfficeFlow.Domain.Enums;

namespace OfficeFlow.Application.Reservations.Dtos;

public sealed record ReservationDto(
    Guid Id,
    Guid TenantId,
    Guid SpaceId,
    string SpaceName,
    SpaceType SpaceType,
    DateTime StartTimeUtc,
    DateTime EndTimeUtc,
    decimal TotalCostAmount,
    string Currency,
    ReservationStatus Status,
    PaymentStatus PaymentStatus,
    DateTime PaymentDueAtUtc,
    DateTime? PaidAtUtc,
    DateTime CreatedAtUtc,
    string? Notes);
