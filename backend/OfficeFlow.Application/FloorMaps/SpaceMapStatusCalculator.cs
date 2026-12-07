using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Enums;

namespace OfficeFlow.Application.FloorMaps;

/// <summary>
/// Resolves map availability colors from overlapping Pending/Confirmed reservations.
/// Unpaid hold (even if auto-confirmed) stays Pending (yellow).
/// Priority: Confirmed+Paid (Occupied) &gt; Pending or Confirmed+Unpaid &gt; Available.
/// </summary>
public static class SpaceMapStatusCalculator
{
    public static SpaceMapAvailabilityStatus Resolve(
        Guid spaceId,
        IEnumerable<Reservation> overlappingReservations)
    {
        ArgumentNullException.ThrowIfNull(overlappingReservations);

        var forSpace = overlappingReservations
            .Where(reservation => reservation.SpaceId == spaceId)
            .ToList();

        if (forSpace.Any(IsPaidConfirmed))
        {
            return SpaceMapAvailabilityStatus.Occupied;
        }

        if (forSpace.Any(IsPendingHold))
        {
            return SpaceMapAvailabilityStatus.Pending;
        }

        return SpaceMapAvailabilityStatus.Available;
    }

    private static bool IsPaidConfirmed(Reservation reservation) =>
        reservation.Status == ReservationStatus.Confirmed &&
        reservation.PaymentStatus == PaymentStatus.Paid;

    private static bool IsPendingHold(Reservation reservation) =>
        reservation.Status == ReservationStatus.Pending ||
        (reservation.Status == ReservationStatus.Confirmed &&
         reservation.PaymentStatus == PaymentStatus.Unpaid);

    public static IReadOnlyDictionary<Guid, SpaceMapAvailabilityStatus> ResolveMany(
        IEnumerable<Guid> spaceIds,
        IEnumerable<Reservation> overlappingReservations)
    {
        ArgumentNullException.ThrowIfNull(spaceIds);
        ArgumentNullException.ThrowIfNull(overlappingReservations);

        var reservations = overlappingReservations.ToList();
        return spaceIds.ToDictionary(
            spaceId => spaceId,
            spaceId => Resolve(spaceId, reservations));
    }
}
