using OfficeFlow.Application.Locations.Dtos;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.Locations.Mappings;

public static class LocationMappings
{
    public static LocationDto ToDto(this Location location, int spaceCount = 0) =>
        new(
            location.Id,
            location.NameEn,
            location.NamePl,
            location.Code,
            location.Address,
            location.DescriptionEn,
            location.DescriptionPl,
            BuildImageUrl(location.ImageRelativePath),
            location.MinFloorNumber,
            location.MaxFloorNumber,
            location.AutoConfirmReservations,
            location.IsActive,
            location.CreatedAtUtc,
            spaceCount);

    private static string? BuildImageUrl(string? relativePath)
    {
        if (string.IsNullOrWhiteSpace(relativePath))
        {
            return null;
        }

        return "/" + relativePath.TrimStart('/').Replace('\\', '/');
    }
}
