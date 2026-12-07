using OfficeFlow.Domain.Common;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Domain.Entities;

/// <summary>
/// Physical site / building that groups floors and rentable spaces.
/// </summary>
public sealed class Location : Entity
{
    public const int DefaultMinFloorNumber = 0;
    public const int DefaultMaxFloorNumber = 2;

    public string NameEn { get; private set; } = null!;
    public string NamePl { get; private set; } = null!;
    public string Code { get; private set; } = null!;
    public string? Address { get; private set; }
    public string? DescriptionEn { get; private set; }
    public string? DescriptionPl { get; private set; }

    /// <summary>
    /// Optional exterior / aerial image path under wwwroot (e.g. uploads/locations/{id}.jpg).
    /// </summary>
    public string? ImageRelativePath { get; private set; }

    /// <summary>
    /// Inclusive lowest floor index available in this building.
    /// </summary>
    public int MinFloorNumber { get; private set; }

    /// <summary>
    /// Inclusive highest floor index available in this building.
    /// </summary>
    public int MaxFloorNumber { get; private set; }

    /// <summary>
    /// When true, new reservations for free spaces are confirmed immediately.
    /// </summary>
    public bool AutoConfirmReservations { get; private set; }

    public bool IsActive { get; private set; }
    public DateTime CreatedAtUtc { get; private set; }

    private Location()
    {
    }

    public Location(
        string nameEn,
        string namePl,
        string code,
        string? address = null,
        string? descriptionEn = null,
        string? descriptionPl = null,
        DateTime? createdAtUtc = null,
        int minFloorNumber = DefaultMinFloorNumber,
        int maxFloorNumber = DefaultMaxFloorNumber,
        bool autoConfirmReservations = false)
        : this(
            Guid.NewGuid(),
            nameEn,
            namePl,
            code,
            address,
            descriptionEn,
            descriptionPl,
            createdAtUtc,
            minFloorNumber,
            maxFloorNumber,
            autoConfirmReservations)
    {
    }

    public Location(
        Guid id,
        string nameEn,
        string namePl,
        string code,
        string? address = null,
        string? descriptionEn = null,
        string? descriptionPl = null,
        DateTime? createdAtUtc = null,
        int minFloorNumber = DefaultMinFloorNumber,
        int maxFloorNumber = DefaultMaxFloorNumber,
        bool autoConfirmReservations = false)
        : base(id)
    {
        SetNames(nameEn, namePl);
        SetCode(code);
        SetAddress(address);
        SetDescriptions(descriptionEn, descriptionPl);
        ConfigureFloors(minFloorNumber, maxFloorNumber);
        SetAutoConfirmReservations(autoConfirmReservations);
        IsActive = true;
        CreatedAtUtc = NormalizeUtc(createdAtUtc ?? DateTime.UtcNow);
    }

    public string ResolveName(string? languageTag) =>
        LocalizedContent.Resolve(NameEn, NamePl, languageTag);

    public string? ResolveDescription(string? languageTag) =>
        LocalizedContent.ResolveOptional(DescriptionEn, DescriptionPl, languageTag);

    public void SetNames(string nameEn, string namePl)
    {
        if (string.IsNullOrWhiteSpace(nameEn))
        {
            throw new DomainException("Location English name is required.");
        }

        if (string.IsNullOrWhiteSpace(namePl))
        {
            throw new DomainException("Location Polish name is required.");
        }

        NameEn = nameEn.Trim();
        NamePl = namePl.Trim();
    }

    public void SetCode(string code)
    {
        if (string.IsNullOrWhiteSpace(code))
        {
            throw new DomainException("Location code is required.");
        }

        Code = code.Trim().ToUpperInvariant();
    }

    public void SetAddress(string? address) =>
        Address = NormalizeOptional(address);

    public void SetDescriptions(string? descriptionEn, string? descriptionPl)
    {
        DescriptionEn = NormalizeOptional(descriptionEn);
        DescriptionPl = NormalizeOptional(descriptionPl);
    }

    public void SetImage(string relativePath)
    {
        if (string.IsNullOrWhiteSpace(relativePath))
        {
            throw new DomainException("Location image path is required.");
        }

        ImageRelativePath = relativePath.Trim().Replace('\\', '/');
    }

    public void ClearImage() => ImageRelativePath = null;

    public void ConfigureFloors(int minFloorNumber, int maxFloorNumber)
    {
        if (minFloorNumber < Space.MinFloorNumber || maxFloorNumber > Space.MaxFloorNumber)
        {
            throw new DomainException(
                $"Floor range must stay within {Space.MinFloorNumber}…{Space.MaxFloorNumber}.");
        }

        if (minFloorNumber > maxFloorNumber)
        {
            throw new DomainException("Minimum floor cannot be greater than maximum floor.");
        }

        MinFloorNumber = minFloorNumber;
        MaxFloorNumber = maxFloorNumber;
    }

    public void EnsureFloorInRange(int floorNumber)
    {
        if (floorNumber < MinFloorNumber || floorNumber > MaxFloorNumber)
        {
            throw new DomainException(
                $"Floor {floorNumber} is outside this location's range ({MinFloorNumber}…{MaxFloorNumber}).");
        }
    }

    public void SetAutoConfirmReservations(bool enabled) =>
        AutoConfirmReservations = enabled;

    public void Activate() => IsActive = true;

    public void Deactivate() => IsActive = false;

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static DateTime NormalizeUtc(DateTime value)
    {
        if (value.Kind == DateTimeKind.Unspecified)
        {
            value = DateTime.SpecifyKind(value, DateTimeKind.Utc);
        }

        return value.ToUniversalTime();
    }
}
