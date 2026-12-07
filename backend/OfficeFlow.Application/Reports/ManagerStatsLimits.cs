namespace OfficeFlow.Application.Reports;

/// <summary>
/// Caps for manager ledger / chart queries.
/// </summary>
public static class ManagerStatsLimits
{
    /// <summary>
    /// Maximum inclusive span between fromUtc and toUtc (calendar days).
    /// Chart uses one bar per day within this window.
    /// </summary>
    public const int MaxRangeDays = 90;
}
