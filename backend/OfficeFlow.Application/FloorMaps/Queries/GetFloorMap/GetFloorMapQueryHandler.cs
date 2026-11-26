using MediatR;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.FloorMaps.Dtos;
using OfficeFlow.Application.FloorMaps.Mappings;
using OfficeFlow.Domain.ValueObjects;

namespace OfficeFlow.Application.FloorMaps.Queries.GetFloorMap;

public sealed class GetFloorMapQueryHandler : IRequestHandler<GetFloorMapQuery, FloorMapDto>
{
    private readonly IFloorPlanRepository _floorPlanRepository;
    private readonly ISpaceRepository _spaceRepository;
    private readonly IReservationRepository _reservationRepository;

    public GetFloorMapQueryHandler(
        IFloorPlanRepository floorPlanRepository,
        ISpaceRepository spaceRepository,
        IReservationRepository reservationRepository)
    {
        _floorPlanRepository = floorPlanRepository;
        _spaceRepository = spaceRepository;
        _reservationRepository = reservationRepository;
    }

    public async Task<FloorMapDto> Handle(
        GetFloorMapQuery request,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var preview = ResolvePreviewWindow(request.FromUtc, request.ToUtc, now);

        var floorPlan = await _floorPlanRepository.GetByFloorNumberAsync(
            request.FloorNumber,
            cancellationToken);

        var spaces = await _spaceRepository.GetByFloorNumberAsync(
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

    /// <summary>
    /// Default preview is a 1-second window at "now" so hourly resources show current occupancy.
    /// </summary>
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
