using MediatR;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.FloorMaps.Dtos;
using OfficeFlow.Application.FloorMaps.Mappings;
using OfficeFlow.Domain.Exceptions;
using OfficeFlow.Domain.ValueObjects;

namespace OfficeFlow.Application.FloorMaps.Queries.GetFloorMap;

public sealed class GetFloorMapQueryHandler : IRequestHandler<GetFloorMapQuery, FloorMapDto>
{
    private readonly IFloorPlanRepository _floorPlanRepository;
    private readonly ISpaceRepository _spaceRepository;
    private readonly IReservationRepository _reservationRepository;
    private readonly ILocationRepository _locationRepository;

    public GetFloorMapQueryHandler(
        IFloorPlanRepository floorPlanRepository,
        ISpaceRepository spaceRepository,
        IReservationRepository reservationRepository,
        ILocationRepository locationRepository)
    {
        _floorPlanRepository = floorPlanRepository;
        _spaceRepository = spaceRepository;
        _reservationRepository = reservationRepository;
        _locationRepository = locationRepository;
    }

    public async Task<FloorMapDto> Handle(
        GetFloorMapQuery request,
        CancellationToken cancellationToken)
    {
        var location = await _locationRepository.GetByIdAsync(request.LocationId, cancellationToken);
        if (location is null)
        {
            throw new DomainException($"Location '{request.LocationId}' was not found.");
        }

        var now = DateTime.UtcNow;
        var preview = ResolvePreviewWindow(request.FromUtc, request.ToUtc, now);

        var floorPlan = await _floorPlanRepository.GetByLocationAndFloorAsync(
            request.LocationId,
            request.FloorNumber,
            cancellationToken);

        var spaces = await _spaceRepository.GetByLocationAndFloorAsync(
            request.LocationId,
            request.FloorNumber,
            cancellationToken);

        var mappedSpaces = spaces
            .Where(space => space.MapPolygon is not null)
            .ToList();

        var spaceIds = mappedSpaces.Select(space => space.Id).ToList();
        var overlapping = await _reservationRepository.GetActiveOverlappingForSpacesAsync(
            spaceIds,
            preview.StartUtc,
            preview.EndUtc,
            cancellationToken);

        var statuses = SpaceMapStatusCalculator.ResolveMany(spaceIds, overlapping);

        var spaceDtos = mappedSpaces
            .Select(space => space.ToFloorMapSpaceDto(statuses[space.Id]))
            .ToList();

        return new FloorMapDto(
            request.FloorNumber,
            floorPlan?.ToDto(),
            preview.StartUtc,
            preview.EndUtc,
            spaceDtos);
    }

    private static DateRange ResolvePreviewWindow(
        DateTime? fromUtc,
        DateTime? toUtc,
        DateTime nowUtc)
    {
        if (fromUtc.HasValue && toUtc.HasValue)
        {
            return new DateRange(fromUtc.Value, toUtc.Value);
        }

        if (fromUtc.HasValue)
        {
            return new DateRange(fromUtc.Value, fromUtc.Value.AddHours(1));
        }

        if (toUtc.HasValue)
        {
            return new DateRange(toUtc.Value.AddHours(-1), toUtc.Value);
        }

        return new DateRange(nowUtc, nowUtc.AddSeconds(1));
    }
}
