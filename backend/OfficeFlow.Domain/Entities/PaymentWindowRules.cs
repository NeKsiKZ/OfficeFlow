using OfficeFlow.Domain.Enums;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Domain.Entities;

/// <summary>
/// Payment deadline windows by space type (from reservation creation).
/// Room: 24 hours; Desk / Parking: 15 minutes.
/// </summary>
public static class PaymentWindowRules
{
    public static readonly TimeSpan RoomPaymentWindow = TimeSpan.FromHours(24);
    public static readonly TimeSpan HourlySpacePaymentWindow = TimeSpan.FromMinutes(15);

    public static TimeSpan GetWindow(SpaceType spaceType) =>
        spaceType switch
        {
            SpaceType.Room => RoomPaymentWindow,
            SpaceType.Desk or SpaceType.ParkingSpace => HourlySpacePaymentWindow,
            _ => throw new DomainException($"Unknown space type '{spaceType}' for payment window.")
        };

    public static DateTime CalculateDueAtUtc(SpaceType spaceType, DateTime createdAtUtc)
    {
        var created = NormalizeUtc(createdAtUtc);
        return created.Add(GetWindow(spaceType));
    }

    private static DateTime NormalizeUtc(DateTime value) =>
        value.Kind switch
        {
            DateTimeKind.Unspecified => DateTime.SpecifyKind(value, DateTimeKind.Utc),
            DateTimeKind.Local => value.ToUniversalTime(),
            _ => value
        };
}
