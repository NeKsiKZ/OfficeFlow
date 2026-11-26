using MediatR;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.FloorMaps.Dtos;
using OfficeFlow.Application.FloorMaps.Mappings;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.FloorMaps.Commands.UploadFloorPlan;

public sealed class UploadFloorPlanCommandHandler
    : IRequestHandler<UploadFloorPlanCommand, FloorPlanDto>
{
    private readonly IFloorPlanRepository _floorPlanRepository;
    private readonly IFloorPlanFileStorage _fileStorage;
    private readonly IUnitOfWork _unitOfWork;

    public UploadFloorPlanCommandHandler(
        IFloorPlanRepository floorPlanRepository,
        IFloorPlanFileStorage fileStorage,
        IUnitOfWork unitOfWork)
    {
        _floorPlanRepository = floorPlanRepository;
        _fileStorage = fileStorage;
        _unitOfWork = unitOfWork;
    }

    public async Task<FloorPlanDto> Handle(
        UploadFloorPlanCommand request,
        CancellationToken cancellationToken)
    {
        var existing = await _floorPlanRepository.GetTrackedByFloorNumberAsync(
            request.FloorNumber,
            cancellationToken);

        var previousPath = existing?.RelativePath;

        var relativePath = await _fileStorage.SaveAsync(
            request.FloorNumber,
            request.Content,
            request.ContentType,
            request.FileExtension,
            cancellationToken);

        var now = DateTime.UtcNow;

        if (existing is null)
        {
            var created = new FloorPlan(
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
