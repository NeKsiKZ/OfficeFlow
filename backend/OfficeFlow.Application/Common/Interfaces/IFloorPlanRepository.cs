using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.Common.Interfaces;

public interface IFloorPlanRepository
{
    Task<FloorPlan?> GetByLocationAndFloorAsync(
        Guid locationId,
        int floorNumber,
        CancellationToken cancellationToken = default);

    Task<FloorPlan?> GetTrackedByLocationAndFloorAsync(
        Guid locationId,
        int floorNumber,
        CancellationToken cancellationToken = default);

    Task AddAsync(FloorPlan floorPlan, CancellationToken cancellationToken = default);
}
