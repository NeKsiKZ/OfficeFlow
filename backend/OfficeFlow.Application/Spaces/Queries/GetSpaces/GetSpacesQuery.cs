using MediatR;
using OfficeFlow.Application.Spaces.Dtos;
using OfficeFlow.Domain.Enums;

namespace OfficeFlow.Application.Spaces.Queries.GetSpaces;

public sealed record GetSpacesQuery(
    Guid? LocationId = null,
    SpaceType? Type = null,
    decimal? MinPrice = null,
    decimal? MaxPrice = null,
    decimal? MinAreaSquareMeters = null,
    decimal? MaxAreaSquareMeters = null,
    int? MinCapacity = null,
    int? MaxCapacity = null) : IRequest<IReadOnlyList<SpaceDto>>;
