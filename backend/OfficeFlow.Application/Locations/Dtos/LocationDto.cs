namespace OfficeFlow.Application.Locations.Dtos;

public sealed record LocationDto(
    Guid Id,
    string NameEn,
    string NamePl,
    string Code,
    string? Address,
    string? DescriptionEn,
    string? DescriptionPl,
    string? ImageUrl,
    int MinFloorNumber,
    int MaxFloorNumber,
    bool AutoConfirmReservations,
    bool IsActive,
    DateTime CreatedAtUtc,
    int SpaceCount);
