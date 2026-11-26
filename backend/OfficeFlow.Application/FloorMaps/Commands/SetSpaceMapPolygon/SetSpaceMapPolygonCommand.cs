using MediatR;
using OfficeFlow.Application.FloorMaps.Dtos;

namespace OfficeFlow.Application.FloorMaps.Commands.SetSpaceMapPolygon;

public sealed record SetSpaceMapPolygonCommand(
    Guid SpaceId,
    IReadOnlyList<MapPointDto> Points) : IRequest<Unit>;
