using FluentAssertions;
using FluentValidation.TestHelper;
using OfficeFlow.Application.Reports;
using OfficeFlow.Application.Reports.Queries.GetManagerStats;

namespace OfficeFlow.Tests.Application.Reports;

public sealed class GetManagerStatsQueryValidatorTests
{
    private readonly GetManagerStatsQueryValidator _validator = new();

    [Fact]
    public void Validate_AcceptsRangeWithinMaxMonths()
    {
        var from = new DateTime(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var to = new DateTime(2026, 12, 31, 23, 59, 59, DateTimeKind.Utc);

        ManagerStatsLimits.InclusiveMonthSpan(from, to).Should().Be(ManagerStatsLimits.MaxRangeMonths);

        var result = _validator.TestValidate(new GetManagerStatsQuery(from, to));

        result.ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void Validate_RejectsRangeLongerThanMaxMonths()
    {
        var from = new DateTime(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var to = new DateTime(2027, 1, 1, 0, 0, 0, DateTimeKind.Utc);

        var result = _validator.TestValidate(new GetManagerStatsQuery(from, to));

        result.ShouldHaveValidationErrorFor(query => query)
            .WithErrorMessage($"Report range cannot exceed {ManagerStatsLimits.MaxRangeMonths} months.");
    }
}
