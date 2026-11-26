using MediatR;
using OfficeFlow.Application.Common.Exceptions;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.FloorMaps.Commands.ClearSpaceMapPolygon;

public sealed class ClearSpaceMapPolygonCommandHandler
    : IRequestHandler<ClearSpaceMapPolygonCommand, Unit>
{
    private readonly ISpaceRepository _spaceRepository;
    private readonly IUnitOfWork _unitOfWork;

    public ClearSpaceMapPolygonCommandHandler(
        ISpaceRepository spaceRepository,
        IUnitOfWork unitOfWork)
    {
        _spaceRepository = spaceRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<Unit> Handle(
        ClearSpaceMapPolygonCommand request,
        CancellationToken cancellationToken)
    {
        var space = await _spaceRepository.GetTrackedByIdAsync(
            request.SpaceId,
            cancellationToken);

        if (space is null)
        {
            throw new NotFoundException(nameof(Space), request.SpaceId);
        }

        space.ClearMapPolygon();
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return Unit.Value;
    }
}
