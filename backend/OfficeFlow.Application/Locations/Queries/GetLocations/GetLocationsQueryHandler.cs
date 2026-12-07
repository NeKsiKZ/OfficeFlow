using MediatR;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Locations.Dtos;
using OfficeFlow.Application.Locations.Mappings;

namespace OfficeFlow.Application.Locations.Queries.GetLocations;

public sealed class GetLocationsQueryHandler
    : IRequestHandler<GetLocationsQuery, IReadOnlyList<LocationDto>>
{
    private readonly ILocationRepository _locationRepository;

    public GetLocationsQueryHandler(ILocationRepository locationRepository)
    {
        _locationRepository = locationRepository;
    }

    public async Task<IReadOnlyList<LocationDto>> Handle(
        GetLocationsQuery request,
        CancellationToken cancellationToken)
    {
        var locations = await _locationRepository.GetAllAsync(request.IsActive, cancellationToken);
        var counts = await _locationRepository.CountSpacesByLocationAsync(cancellationToken);

        return locations
            .Select(location =>
            {
                counts.TryGetValue(location.Id, out var spaceCount);
                return location.ToDto(spaceCount);
            })
            .ToList();
    }
}
