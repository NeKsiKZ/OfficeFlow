using MediatR;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Locations.Dtos;
using OfficeFlow.Application.Locations.Mappings;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Application.Locations.Commands.UploadLocationImage;

public sealed class UploadLocationImageCommandHandler
    : IRequestHandler<UploadLocationImageCommand, LocationDto>
{
    private readonly ILocationRepository _locationRepository;
    private readonly ILocationImageFileStorage _fileStorage;
    private readonly IUnitOfWork _unitOfWork;

    public UploadLocationImageCommandHandler(
        ILocationRepository locationRepository,
        ILocationImageFileStorage fileStorage,
        IUnitOfWork unitOfWork)
    {
        _locationRepository = locationRepository;
        _fileStorage = fileStorage;
        _unitOfWork = unitOfWork;
    }

    public async Task<LocationDto> Handle(
        UploadLocationImageCommand request,
        CancellationToken cancellationToken)
    {
        var location = await _locationRepository.GetTrackedByIdAsync(
            request.LocationId,
            cancellationToken);

        if (location is null)
        {
            throw new DomainException($"Location '{request.LocationId}' was not found.");
        }

        var previousPath = location.ImageRelativePath;

        var relativePath = await _fileStorage.SaveAsync(
            request.LocationId,
            request.Content,
            request.ContentType,
            request.FileExtension,
            cancellationToken);

        location.SetImage(relativePath);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        if (!string.IsNullOrWhiteSpace(previousPath) &&
            !string.Equals(previousPath, relativePath, StringComparison.OrdinalIgnoreCase))
        {
            await _fileStorage.DeleteIfExistsAsync(previousPath, cancellationToken);
        }

        var spaceCount = await _locationRepository.CountSpacesAsync(location.Id, cancellationToken);
        return location.ToDto(spaceCount);
    }
}
