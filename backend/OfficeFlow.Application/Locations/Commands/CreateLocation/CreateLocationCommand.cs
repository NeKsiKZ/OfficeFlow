using MediatR;
using OfficeFlow.Application.Locations.Dtos;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.Locations.Commands.CreateLocation;

public sealed record CreateLocationCommand(
    string NameEn,
    string NamePl,
    string Code,
    string? Address = null,
    string? DescriptionEn = null,
    string? DescriptionPl = null,
    int MinFloorNumber = Location.DefaultMinFloorNumber,
    int MaxFloorNumber = Location.DefaultMaxFloorNumber,
    bool AutoConfirmReservations = false) : IRequest<LocationDto>;
