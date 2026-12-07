namespace OfficeFlow.Application.Locations.Dtos;

public sealed record LocationDto(
    Guid Id,
    string Name,
    string Code,
    string? Address,
    string? Description,
    string? ImageUrl,
    int MinFloorNumber,
    int MaxFloorNumber,
    bool AutoConfirmReservations,
    bool IsActive,
    DateTime CreatedAtUtc,
    int SpaceCount);
