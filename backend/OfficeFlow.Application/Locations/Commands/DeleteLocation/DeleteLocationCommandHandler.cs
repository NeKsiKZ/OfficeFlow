using MediatR;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Application.Locations.Commands.DeleteLocation;

public sealed class DeleteLocationCommandHandler : IRequestHandler<DeleteLocationCommand>
{
    private readonly ILocationRepository _locationRepository;
    private readonly IUnitOfWork _unitOfWork;

    public DeleteLocationCommandHandler(
        ILocationRepository locationRepository,
        IUnitOfWork unitOfWork)
    {
        _locationRepository = locationRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task Handle(DeleteLocationCommand request, CancellationToken cancellationToken)
    {
        var location = await _locationRepository.GetTrackedByIdAsync(
            request.LocationId,
            cancellationToken);

        if (location is null)
        {
            throw new DomainException($"Location '{request.LocationId}' was not found.");
        }

        if (await _locationRepository.HasSpacesAsync(location.Id, cancellationToken))
        {
            throw new DomainException(
                "Cannot delete a location that still has spaces. Move or delete spaces first.");
        }

        await _locationRepository.DeleteAsync(location, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }
}
