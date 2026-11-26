using MediatR;

namespace OfficeFlow.Application.FloorMaps.Commands.ClearSpaceMapPolygon;

public sealed record ClearSpaceMapPolygonCommand(Guid SpaceId) : IRequest<Unit>;
