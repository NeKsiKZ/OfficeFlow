using MediatR;
using OfficeFlow.Application.Locations.Dtos;

namespace OfficeFlow.Application.Locations.Commands.UpdateLocation;

public sealed record UpdateLocationCommand(
    Guid LocationId,
    string Name,
    string? Address = null,
    string? Description = null,
    bool IsActive = true,
    int? MinFloorNumber = null,
    int? MaxFloorNumber = null,
    bool? AutoConfirmReservations = null) : IRequest<LocationDto>;
