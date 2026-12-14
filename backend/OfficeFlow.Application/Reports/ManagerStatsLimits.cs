namespace OfficeFlow.Application.Reports;

/// <summary>
/// Caps for manager ledger / chart queries.
/// </summary>
public static class ManagerStatsLimits
{
    /// <summary>
    /// Maximum inclusive calendar-month span between fromUtc and toUtc.
    /// </summary>
    public const int MaxRangeMonths = 24;

    /// <summary>
    /// Inclusive day span at or below this uses daily bars; longer ranges use monthly bars.
    /// </summary>
    public const int DailySeriesMaxDays = 62;

    /// <summary>
    /// Inclusive calendar months covered by [from, to] (same month → 1).
    /// </summary>
    public static int InclusiveMonthSpan(DateTime fromUtc, DateTime toUtc)
    {
        var from = fromUtc.Date;
        var to = toUtc.Date;
        if (from > to)
        {
            (from, to) = (to, from);
        }

        return ((to.Year - from.Year) * 12) + to.Month - from.Month + 1;
    }

    public static int InclusiveDaySpan(DateTime fromUtc, DateTime toUtc)
    {
        var from = fromUtc.Date;
        var to = toUtc.Date;
        if (from > to)
        {
            (from, to) = (to, from);
        }

        return (int)(to - from).TotalDays + 1;
    }
}
