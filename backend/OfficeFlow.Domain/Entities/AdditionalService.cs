using OfficeFlow.Domain.Common;
using OfficeFlow.Domain.Enums;
using OfficeFlow.Domain.Exceptions;
using OfficeFlow.Domain.ValueObjects;

namespace OfficeFlow.Domain.Entities;

/// <summary>
/// Optional add-on service that can be attached to a reservation
/// (parking, media, storage locker, etc.) for selected space types only.
/// </summary>
public sealed class AdditionalService : Entity
{
    private readonly List<Reservation> _reservations = [];

    public string NameEn { get; private set; } = null!;
    public string NamePl { get; private set; } = null!;
    public string? DescriptionEn { get; private set; }
    public string? DescriptionPl { get; private set; }
    public Money Price { get; private set; } = null!;

    /// <summary>
    /// Space types that may include this add-on. Mutate only via <see cref="SetApplicableSpaceTypes"/>.
    /// </summary>
    public List<SpaceType> ApplicableSpaceTypes { get; private set; } = [];

    public IReadOnlyCollection<Reservation> Reservations => _reservations.AsReadOnly();

    private AdditionalService()
    {
    }

    public AdditionalService(
        string nameEn,
        string namePl,
        Money price,
        IEnumerable<SpaceType> applicableSpaceTypes,
        string? descriptionEn = null,
        string? descriptionPl = null)
        : this(Guid.NewGuid(), nameEn, namePl, price, applicableSpaceTypes, descriptionEn, descriptionPl)
    {
    }

    public AdditionalService(
        Guid id,
        string nameEn,
        string namePl,
        Money price,
        IEnumerable<SpaceType> applicableSpaceTypes,
        string? descriptionEn = null,
        string? descriptionPl = null)
        : base(id)
    {
        ArgumentNullException.ThrowIfNull(price);
        SetNames(nameEn, namePl);
        Price = price;
        SetDescriptions(descriptionEn, descriptionPl);
        SetApplicableSpaceTypes(applicableSpaceTypes);
    }

    public string ResolveName(string? languageTag) =>
        LocalizedContent.Resolve(NameEn, NamePl, languageTag);

    public string? ResolveDescription(string? languageTag) =>
        LocalizedContent.ResolveOptional(DescriptionEn, DescriptionPl, languageTag);

    public void SetNames(string nameEn, string namePl)
    {
        if (string.IsNullOrWhiteSpace(nameEn))
        {
            throw new DomainException("Service English name is required.");
        }

        if (string.IsNullOrWhiteSpace(namePl))
        {
            throw new DomainException("Service Polish name is required.");
        }

        NameEn = nameEn.Trim();
        NamePl = namePl.Trim();
    }

    public void SetDescriptions(string? descriptionEn, string? descriptionPl)
    {
        DescriptionEn = NormalizeOptional(descriptionEn);
        DescriptionPl = NormalizeOptional(descriptionPl);
    }

    public void SetPrice(Money price)
    {
        ArgumentNullException.ThrowIfNull(price);
        Price = price;
    }

    public void SetApplicableSpaceTypes(IEnumerable<SpaceType> applicableSpaceTypes)
    {
        ArgumentNullException.ThrowIfNull(applicableSpaceTypes);

        var distinct = applicableSpaceTypes
            .Distinct()
            .OrderBy(type => type)
            .ToList();

        if (distinct.Count == 0)
        {
            throw new DomainException(
                "At least one applicable space type is required for an additional service.");
        }

        foreach (var spaceType in distinct)
        {
            if (!Enum.IsDefined(typeof(SpaceType), spaceType))
            {
                throw new DomainException($"Unknown space type '{spaceType}'.");
            }
        }

        ApplicableSpaceTypes = distinct;
    }

    public bool AppliesTo(SpaceType spaceType) =>
        ApplicableSpaceTypes.Contains(spaceType);

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
