using MediatR;
using OfficeFlow.Application.Locations.Dtos;

namespace OfficeFlow.Application.Locations.Queries.GetLocations;

public sealed record GetLocationsQuery(bool? IsActive = null)
    : IRequest<IReadOnlyList<LocationDto>>;
