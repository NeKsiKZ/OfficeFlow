using MediatR;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Locations.Dtos;
using OfficeFlow.Application.Locations.Mappings;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Application.Locations.Commands.CreateLocation;

public sealed class CreateLocationCommandHandler
    : IRequestHandler<CreateLocationCommand, LocationDto>
{
    private readonly ILocationRepository _locationRepository;
    private readonly IUnitOfWork _unitOfWork;

    public CreateLocationCommandHandler(
        ILocationRepository locationRepository,
        IUnitOfWork unitOfWork)
    {
        _locationRepository = locationRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<LocationDto> Handle(
        CreateLocationCommand request,
        CancellationToken cancellationToken)
    {
        var existing = await _locationRepository.GetByCodeAsync(request.Code, cancellationToken);
        if (existing is not null)
        {
            throw new DomainException($"Location code '{request.Code.Trim().ToUpperInvariant()}' is already in use.");
        }

        var location = new Location(
            request.NameEn,
            request.NamePl,
            request.Code,
            request.Address,
            request.DescriptionEn,
            request.DescriptionPl,
            DateTime.UtcNow,
            request.MinFloorNumber,
            request.MaxFloorNumber,
            request.AutoConfirmReservations);

        await _locationRepository.AddAsync(location, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return location.ToDto();
    }
}
