using OfficeFlow.Domain.Enums;

namespace OfficeFlow.Application.FloorMaps.Dtos;

public sealed record MapPointDto(double X, double Y);

public sealed record FloorPlanDto(
    int FloorNumber,
    string ImageUrl,
    string ContentType,
    int WidthPx,
    int HeightPx,
    DateTime UpdatedAtUtc);

public sealed record FloorMapSpaceDto(
    Guid Id,
    string Name,
    string Code,
    SpaceType Type,
    bool IsActive,
    string? Description,
    decimal? HourlyRate,
    decimal? MonthlySubscriptionRate,
    string? Currency,
    decimal? AreaSquareMeters,
    int? Capacity,
    string? SpotNumber,
    int FloorNumber,
    IReadOnlyList<MapPointDto> Polygon,
    SpaceMapAvailabilityStatus AvailabilityStatus);

public sealed record FloorMapDto(
    int FloorNumber,
    FloorPlanDto? FloorPlan,
    DateTime PreviewFromUtc,
    DateTime PreviewToUtc,
    IReadOnlyList<FloorMapSpaceDto> Spaces);
