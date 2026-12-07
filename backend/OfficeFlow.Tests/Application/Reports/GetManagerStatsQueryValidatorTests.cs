using FluentAssertions;
using FluentValidation.TestHelper;
using OfficeFlow.Application.Reports;
using OfficeFlow.Application.Reports.Queries.GetManagerStats;

namespace OfficeFlow.Tests.Application.Reports;

public sealed class GetManagerStatsQueryValidatorTests
{
    private readonly GetManagerStatsQueryValidator _validator = new();

    [Fact]
    public void Validate_AcceptsRangeWithinMaxDays()
    {
        var from = new DateTime(2026, 10, 1, 0, 0, 0, DateTimeKind.Utc);
        var to = from.AddDays(ManagerStatsLimits.MaxRangeDays - 1);

        var result = _validator.TestValidate(new GetManagerStatsQuery(from, to));

        result.ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void Validate_RejectsRangeLongerThanMaxDays()
    {
        var from = new DateTime(2026, 10, 1, 0, 0, 0, DateTimeKind.Utc);
        var to = from.AddDays(ManagerStatsLimits.MaxRangeDays);

        var result = _validator.TestValidate(new GetManagerStatsQuery(from, to));

        result.ShouldHaveValidationErrorFor(query => query)
            .WithErrorMessage($"Report range cannot exceed {ManagerStatsLimits.MaxRangeDays} days.");
    }
}
