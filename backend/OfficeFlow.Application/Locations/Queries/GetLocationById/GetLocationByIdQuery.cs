using MediatR;
using OfficeFlow.Application.Locations.Dtos;

namespace OfficeFlow.Application.Locations.Queries.GetLocationById;

public sealed record GetLocationByIdQuery(Guid LocationId) : IRequest<LocationDto>;
