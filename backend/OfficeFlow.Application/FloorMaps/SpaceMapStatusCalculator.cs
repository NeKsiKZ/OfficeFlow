using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Enums;

namespace OfficeFlow.Application.FloorMaps;

/// <summary>
/// Resolves map availability colors from overlapping Pending/Confirmed reservations.
/// Priority: Confirmed (Occupied) &gt; Pending &gt; Available.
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

        if (forSpace.Any(reservation => reservation.Status == ReservationStatus.Confirmed))
        {
            return SpaceMapAvailabilityStatus.Occupied;
        }

        if (forSpace.Any(reservation => reservation.Status == ReservationStatus.Pending))
        {
            return SpaceMapAvailabilityStatus.Pending;
        }

        return SpaceMapAvailabilityStatus.Available;
    }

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
