using OfficeFlow.Application.FloorMaps.Dtos;
using OfficeFlow.Application.Spaces.Mappings;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Enums;

namespace OfficeFlow.Application.FloorMaps.Mappings;

public static class FloorMapMappings
{
    public static FloorPlanDto ToDto(this FloorPlan plan) =>
        new(
            plan.FloorNumber,
            BuildImageUrl(plan.RelativePath),
            plan.ContentType,
            plan.WidthPx,
            plan.HeightPx,
            plan.UpdatedAtUtc);

    public static FloorMapSpaceDto ToFloorMapSpaceDto(
        this Space space,
        SpaceMapAvailabilityStatus status)
    {
        var baseDto = space.ToDto();
        var polygon = space.MapPolygon?.Points
            .Select(point => new MapPointDto(point.X, point.Y))
            .ToList()
            ?? [];

        return new FloorMapSpaceDto(
            baseDto.Id,
            baseDto.Name,
            baseDto.Code,
            baseDto.Type,
            baseDto.IsActive,
            baseDto.Description,
            baseDto.HourlyRate,
            baseDto.MonthlySubscriptionRate,
            baseDto.Currency,
            baseDto.AreaSquareMeters,
            baseDto.Capacity,
            baseDto.SpotNumber,
            baseDto.FloorNumber,
            polygon,
            status);
    }

    private static string BuildImageUrl(string relativePath) =>
        "/" + relativePath.TrimStart('/').Replace('\\', '/');
}
