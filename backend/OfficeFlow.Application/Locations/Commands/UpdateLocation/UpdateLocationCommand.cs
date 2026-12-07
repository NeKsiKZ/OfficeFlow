using MediatR;
using OfficeFlow.Application.Locations.Dtos;

namespace OfficeFlow.Application.Locations.Commands.UpdateLocation;

public sealed record UpdateLocationCommand(
    Guid LocationId,
    string NameEn,
    string NamePl,
    string? Address = null,
    string? DescriptionEn = null,
    string? DescriptionPl = null,
    bool IsActive = true,
    int? MinFloorNumber = null,
    int? MaxFloorNumber = null,
    bool? AutoConfirmReservations = null) : IRequest<LocationDto>;
