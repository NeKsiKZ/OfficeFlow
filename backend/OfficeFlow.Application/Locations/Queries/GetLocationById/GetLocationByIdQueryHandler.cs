using MediatR;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Locations.Dtos;
using OfficeFlow.Application.Locations.Mappings;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Application.Locations.Queries.GetLocationById;

public sealed class GetLocationByIdQueryHandler
    : IRequestHandler<GetLocationByIdQuery, LocationDto>
{
    private readonly ILocationRepository _locationRepository;

    public GetLocationByIdQueryHandler(ILocationRepository locationRepository)
    {
        _locationRepository = locationRepository;
    }

    public async Task<LocationDto> Handle(
        GetLocationByIdQuery request,
        CancellationToken cancellationToken)
    {
        var location = await _locationRepository.GetByIdAsync(request.LocationId, cancellationToken);
        if (location is null)
        {
            throw new DomainException($"Location '{request.LocationId}' was not found.");
        }

        var spaceCount = await _locationRepository.CountSpacesAsync(location.Id, cancellationToken);
        return location.ToDto(spaceCount);
    }
}
