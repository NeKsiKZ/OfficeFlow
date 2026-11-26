using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.Common.Interfaces;

public interface IFloorPlanRepository
{
    Task<FloorPlan?> GetByFloorNumberAsync(
        int floorNumber,
        CancellationToken cancellationToken = default);

    Task<FloorPlan?> GetTrackedByFloorNumberAsync(
        int floorNumber,
        CancellationToken cancellationToken = default);

    Task AddAsync(FloorPlan floorPlan, CancellationToken cancellationToken = default);
}
