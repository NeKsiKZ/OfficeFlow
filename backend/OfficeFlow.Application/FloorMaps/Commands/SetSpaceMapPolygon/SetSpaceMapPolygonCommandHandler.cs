using MediatR;
using OfficeFlow.Application.Common.Exceptions;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.ValueObjects;

namespace OfficeFlow.Application.FloorMaps.Commands.SetSpaceMapPolygon;

public sealed class SetSpaceMapPolygonCommandHandler
    : IRequestHandler<SetSpaceMapPolygonCommand, Unit>
{
    private readonly ISpaceRepository _spaceRepository;
    private readonly IUnitOfWork _unitOfWork;

    public SetSpaceMapPolygonCommandHandler(
        ISpaceRepository spaceRepository,
        IUnitOfWork unitOfWork)
    {
        _spaceRepository = spaceRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<Unit> Handle(
        SetSpaceMapPolygonCommand request,
        CancellationToken cancellationToken)
    {
        var space = await _spaceRepository.GetTrackedByIdAsync(
            request.SpaceId,
            cancellationToken);

        if (space is null)
        {
            throw new NotFoundException(nameof(Space), request.SpaceId);
        }

        var polygon = new MapPolygon(
            request.Points.Select(point => new MapPoint(point.X, point.Y)));

        space.SetMapPolygon(polygon);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return Unit.Value;
    }
}
