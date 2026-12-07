using MediatR;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Locations.Dtos;
using OfficeFlow.Application.Locations.Mappings;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Application.Locations.Commands.UpdateLocation;

public sealed class UpdateLocationCommandHandler
    : IRequestHandler<UpdateLocationCommand, LocationDto>
{
    private readonly ILocationRepository _locationRepository;
    private readonly ISpaceRepository _spaceRepository;
    private readonly IUnitOfWork _unitOfWork;

    public UpdateLocationCommandHandler(
        ILocationRepository locationRepository,
        ISpaceRepository spaceRepository,
        IUnitOfWork unitOfWork)
    {
        _locationRepository = locationRepository;
        _spaceRepository = spaceRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<LocationDto> Handle(
        UpdateLocationCommand request,
        CancellationToken cancellationToken)
    {
        var location = await _locationRepository.GetTrackedByIdAsync(
            request.LocationId,
            cancellationToken);

        if (location is null)
        {
            throw new DomainException($"Location '{request.LocationId}' was not found.");
        }

        location.SetNames(request.NameEn, request.NamePl);
        location.SetAddress(request.Address);
        location.SetDescriptions(request.DescriptionEn, request.DescriptionPl);

        if (request.IsActive)
        {
            location.Activate();
        }
        else
        {
            location.Deactivate();
        }

        if (request.AutoConfirmReservations.HasValue)
        {
            location.SetAutoConfirmReservations(request.AutoConfirmReservations.Value);
        }

        var nextMin = request.MinFloorNumber ?? location.MinFloorNumber;
        var nextMax = request.MaxFloorNumber ?? location.MaxFloorNumber;

        if (nextMin != location.MinFloorNumber || nextMax != location.MaxFloorNumber)
        {
            var spaces = await _spaceRepository.GetAllAsync(
                locationId: location.Id,
                cancellationToken: cancellationToken);

            var outside = spaces
                .Where(space => space.FloorNumber < nextMin || space.FloorNumber > nextMax)
                .Select(space => space.Code)
                .Take(5)
                .ToList();

            if (outside.Count > 0)
            {
                throw new DomainException(
                    $"Cannot shrink floor range to {nextMin}…{nextMax}: spaces outside range ({string.Join(", ", outside)}).");
            }

            location.ConfigureFloors(nextMin, nextMax);
        }

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var spaceCount = await _locationRepository.CountSpacesAsync(location.Id, cancellationToken);
        return location.ToDto(spaceCount);
    }
}
