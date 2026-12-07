using OfficeFlow.Application.Spaces.Dtos;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.Spaces.Mappings;

public static class SpaceMappings
{
    public static SpaceDto ToDto(
        this Space space,
        string? locationNameEn = null,
        string? locationNamePl = null,
        string? locationCode = null) =>
        space switch
        {
            Desk desk => new SpaceDto(
                desk.Id,
                desk.Name,
                desk.Code,
                desk.Type,
                desk.IsActive,
                desk.Description,
                desk.HourlyRate.Amount,
                null,
                desk.HourlyRate.Currency,
                null,
                null,
                null,
                desk.Floor,
                desk.Zone,
                null,
                desk.FloorNumber,
                desk.LocationId,
                locationNameEn,
                locationNamePl,
                locationCode),

            Room room => new SpaceDto(
                room.Id,
                room.Name,
                room.Code,
                room.Type,
                room.IsActive,
                room.Description,
                null,
                room.MonthlySubscriptionRate.Amount,
                room.MonthlySubscriptionRate.Currency,
                room.AreaSquareMeters,
                room.Capacity,
                null,
                null,
                null,
                null,
                room.FloorNumber,
                room.LocationId,
                locationNameEn,
                locationNamePl,
                locationCode),

            ParkingSpace parking => new SpaceDto(
                parking.Id,
                parking.Name,
                parking.Code,
                parking.Type,
                parking.IsActive,
                parking.Description,
                parking.HourlyRate.Amount,
                null,
                parking.HourlyRate.Currency,
                null,
                null,
                parking.SpotNumber,
                null,
                null,
                parking.Level,
                parking.FloorNumber,
                parking.LocationId,
                locationNameEn,
                locationNamePl,
                locationCode),

            _ => throw new InvalidOperationException($"Unsupported space type '{space.GetType().Name}'.")
        };
}
