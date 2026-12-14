namespace OfficeFlow.Application.Reservations;

/// <summary>
/// Pure helpers for presentation historical reservation seeding.
/// History window: mid-2025 through 11 Dec 2026; occupancy free from 12 Dec 2026.
/// </summary>
public static class PresentationReservationSeedPlanner
{
    public const int MinReservationsPerLocation = 60;
    public const int MaxReservationsPerLocation = 150;

    public static readonly DateTime HistoryFromUtc =
        new(2025, 7, 1, 0, 0, 0, DateTimeKind.Utc);

    /// <summary>
    /// Inclusive last day for booking ends (11 Dec 2026).
    /// </summary>
    public static readonly DateTime HistoryLastDayUtc =
        new(2026, 12, 11, 0, 0, 0, DateTimeKind.Utc);

    /// <summary>
    /// From this instant onward no seeded reservation may be active.
    /// </summary>
    public static readonly DateTime OccupancyFreeFromUtc =
        new(2026, 12, 12, 0, 0, 0, DateTimeKind.Utc);

    public static int ResolveReservationCount(string locationCode)
    {
        var hash = 0;
        foreach (var character in locationCode.Trim().ToUpperInvariant())
        {
            hash = unchecked((hash * 397) ^ character);
        }

        var span = MaxReservationsPerLocation - MinReservationsPerLocation + 1;
        return MinReservationsPerLocation + Math.Abs(hash % span);
    }

    public static int StableSeed(string locationCode)
    {
        unchecked
        {
            var hash = 17;
            foreach (var character in locationCode.Trim().ToUpperInvariant())
            {
                hash = (hash * 31) + character;
            }

            return hash == int.MinValue ? 1 : Math.Abs(hash);
        }
    }

    public static bool PeriodEndsBeforeOccupancyFree(DateTime periodEndUtc) =>
        periodEndUtc <= OccupancyFreeFromUtc;

    /// <summary>
    /// First-of-month UTC starts available for 1-month room bookings that end on/before free-from.
    /// </summary>
    public static IReadOnlyList<DateTime> EligibleRoomMonthStarts()
    {
        var starts = new List<DateTime>();
        var cursor = new DateTime(
            HistoryFromUtc.Year,
            HistoryFromUtc.Month,
            1,
            0,
            0,
            0,
            DateTimeKind.Utc);

        // Last room month must end on or before OccupancyFreeFromUtc (Dec 1 2026 + 1 month = Jan 1 2027 is too late).
        // Nov 1 2026 + 1 month = Dec 1 2026 <= Dec 12 2026 ✓
        var lastStart = new DateTime(2026, 11, 1, 0, 0, 0, DateTimeKind.Utc);

        while (cursor <= lastStart)
        {
            starts.Add(cursor);
            cursor = cursor.AddMonths(1);
        }

        return starts;
    }

    public static int TotalHistoryDays() =>
        (int)(HistoryLastDayUtc.Date - HistoryFromUtc.Date).TotalDays + 1;
}
