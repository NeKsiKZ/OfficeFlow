namespace OfficeFlow.Domain.Common;

/// <summary>
/// Resolves bilingual EN/PL content for display. Prefer the requested language, fall back to the other.
/// </summary>
public static class LocalizedContent
{
    public static string Resolve(
        string en,
        string pl,
        string? languageTag)
    {
        var preferPl = IsPolish(languageTag);
        if (preferPl)
        {
            return FirstNonEmpty(pl, en);
        }

        return FirstNonEmpty(en, pl);
    }

    public static string? ResolveOptional(
        string? en,
        string? pl,
        string? languageTag)
    {
        var preferPl = IsPolish(languageTag);
        if (preferPl)
        {
            return FirstNonEmptyOrNull(pl, en);
        }

        return FirstNonEmptyOrNull(en, pl);
    }

    public static bool IsPolish(string? languageTag)
    {
        if (string.IsNullOrWhiteSpace(languageTag))
        {
            return false;
        }

        var normalized = languageTag.Trim().ToLowerInvariant();
        return normalized is "pl" || normalized.StartsWith("pl-", StringComparison.Ordinal);
    }

    private static string FirstNonEmpty(string primary, string secondary)
    {
        if (!string.IsNullOrWhiteSpace(primary))
        {
            return primary.Trim();
        }

        return secondary.Trim();
    }

    private static string? FirstNonEmptyOrNull(string? primary, string? secondary)
    {
        if (!string.IsNullOrWhiteSpace(primary))
        {
            return primary.Trim();
        }

        if (!string.IsNullOrWhiteSpace(secondary))
        {
            return secondary.Trim();
        }

        return null;
    }
}
