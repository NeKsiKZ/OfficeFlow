using MediatR;
using OfficeFlow.Application.Locations.Dtos;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.Locations.Commands.CreateLocation;

public sealed record CreateLocationCommand(
    string Name,
    string Code,
    string? Address = null,
    string? Description = null,
    int MinFloorNumber = Location.DefaultMinFloorNumber,
    int MaxFloorNumber = Location.DefaultMaxFloorNumber,
    bool AutoConfirmReservations = false) : IRequest<LocationDto>;
