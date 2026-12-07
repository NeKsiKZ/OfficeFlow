using MediatR;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.FloorMaps.Dtos;
using OfficeFlow.Application.FloorMaps.Mappings;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Application.FloorMaps.Commands.UploadFloorPlan;

public sealed class UploadFloorPlanCommandHandler
    : IRequestHandler<UploadFloorPlanCommand, FloorPlanDto>
{
    private readonly IFloorPlanRepository _floorPlanRepository;
    private readonly IFloorPlanFileStorage _fileStorage;
    private readonly ILocationRepository _locationRepository;
    private readonly IUnitOfWork _unitOfWork;

    public UploadFloorPlanCommandHandler(
        IFloorPlanRepository floorPlanRepository,
        IFloorPlanFileStorage fileStorage,
        ILocationRepository locationRepository,
        IUnitOfWork unitOfWork)
    {
        _floorPlanRepository = floorPlanRepository;
        _fileStorage = fileStorage;
        _locationRepository = locationRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<FloorPlanDto> Handle(
        UploadFloorPlanCommand request,
        CancellationToken cancellationToken)
    {
        var location = await _locationRepository.GetByIdAsync(request.LocationId, cancellationToken);
        if (location is null)
        {
            throw new DomainException($"Location '{request.LocationId}' was not found.");
        }

        location.EnsureFloorInRange(request.FloorNumber);

        var existing = await _floorPlanRepository.GetTrackedByLocationAndFloorAsync(
            request.LocationId,
            request.FloorNumber,
            cancellationToken);

        var previousPath = existing?.RelativePath;

        var relativePath = await _fileStorage.SaveAsync(
            request.LocationId,
            request.FloorNumber,
            request.Content,
            request.ContentType,
            request.FileExtension,
            cancellationToken);

        var now = DateTime.UtcNow;

        if (existing is null)
        {
            var created = new FloorPlan(
                request.LocationId,
                request.FloorNumber,
                relativePath,
                request.ContentType,
                request.WidthPx,
                request.HeightPx,
                now);

            await _floorPlanRepository.AddAsync(created, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            if (!string.IsNullOrWhiteSpace(previousPath) &&
                !string.Equals(previousPath, relativePath, StringComparison.OrdinalIgnoreCase))
            {
                await _fileStorage.DeleteIfExistsAsync(previousPath, cancellationToken);
            }

            return created.ToDto();
        }

        existing.ReplaceImage(
            relativePath,
            request.ContentType,
            request.WidthPx,
            request.HeightPx,
            now);

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        if (!string.IsNullOrWhiteSpace(previousPath) &&
            !string.Equals(previousPath, relativePath, StringComparison.OrdinalIgnoreCase))
        {
            await _fileStorage.DeleteIfExistsAsync(previousPath, cancellationToken);
        }

        return existing.ToDto();
    }
}
