using MediatR;
using OfficeFlow.Application.FloorMaps.Dtos;

namespace OfficeFlow.Application.FloorMaps.Queries.GetFloorMap;

public sealed record GetFloorMapQuery(
    Guid LocationId,
    int FloorNumber,
    DateTime? FromUtc = null,
    DateTime? ToUtc = null) : IRequest<FloorMapDto>;
