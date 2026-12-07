using MediatR;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Spaces.Dtos;
using OfficeFlow.Application.Spaces.Mappings;

namespace OfficeFlow.Application.Spaces.Queries.GetSpaces;

public sealed class GetSpacesQueryHandler
    : IRequestHandler<GetSpacesQuery, IReadOnlyList<SpaceDto>>
{
    private readonly ISpaceRepository _spaceRepository;
    private readonly ILocationRepository _locationRepository;

    public GetSpacesQueryHandler(
        ISpaceRepository spaceRepository,
        ILocationRepository locationRepository)
    {
        _spaceRepository = spaceRepository;
        _locationRepository = locationRepository;
    }

    public async Task<IReadOnlyList<SpaceDto>> Handle(
        GetSpacesQuery request,
        CancellationToken cancellationToken)
    {
        var spaces = await _spaceRepository.GetAllAsync(
            request.LocationId,
            request.Type,
            request.MinPrice,
            request.MaxPrice,
            request.MinAreaSquareMeters,
            request.MaxAreaSquareMeters,
            request.MinCapacity,
            request.MaxCapacity,
            cancellationToken);

        var locations = await _locationRepository.GetAllAsync(cancellationToken: cancellationToken);
        var locationLookup = locations.ToDictionary(location => location.Id);

        return spaces
            .Select(space =>
            {
                locationLookup.TryGetValue(space.LocationId, out var location);
                return space.ToDto(location?.NameEn, location?.NamePl, location?.Code);
            })
            .ToList();
    }
}
