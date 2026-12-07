using FluentAssertions;
using OfficeFlow.Domain.Common;

namespace OfficeFlow.Tests.Domain.Common;

public sealed class LocalizedContentTests
{
    [Theory]
    [InlineData("pl", "Main", "Główny", "Główny")]
    [InlineData("pl-PL", "Main", "Główny", "Główny")]
    [InlineData("en", "Main", "Główny", "Main")]
    [InlineData("en-US", "Main", "Główny", "Main")]
    [InlineData(null, "Main", "Główny", "Main")]
    public void Resolve_PrefersRequestedLanguageWithFallback(
        string? language,
        string en,
        string pl,
        string expected)
    {
        LocalizedContent.Resolve(en, pl, language).Should().Be(expected);
    }

    [Fact]
    public void Resolve_FallsBackWhenPreferredMissing()
    {
        LocalizedContent.Resolve("Main", "  ", "pl").Should().Be("Main");
        LocalizedContent.Resolve("  ", "Główny", "en").Should().Be("Główny");
    }

    [Fact]
    public void ResolveOptional_ReturnsNullWhenBothEmpty()
    {
        LocalizedContent.ResolveOptional(null, "  ", "en").Should().BeNull();
    }
}
