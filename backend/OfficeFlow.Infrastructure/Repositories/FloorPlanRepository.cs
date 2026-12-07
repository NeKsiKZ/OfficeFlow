using Microsoft.EntityFrameworkCore;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Infrastructure.Persistence;

namespace OfficeFlow.Infrastructure.Repositories;

public sealed class FloorPlanRepository : IFloorPlanRepository
{
    private readonly ApplicationDbContext _dbContext;

    public FloorPlanRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<FloorPlan?> GetByLocationAndFloorAsync(
        Guid locationId,
        int floorNumber,
        CancellationToken cancellationToken = default)
    {
        return await _dbContext.FloorPlans
            .AsNoTracking()
            .FirstOrDefaultAsync(
                plan => plan.LocationId == locationId && plan.FloorNumber == floorNumber,
                cancellationToken);
    }

    public async Task<FloorPlan?> GetTrackedByLocationAndFloorAsync(
        Guid locationId,
        int floorNumber,
        CancellationToken cancellationToken = default)
    {
        return await _dbContext.FloorPlans
            .FirstOrDefaultAsync(
                plan => plan.LocationId == locationId && plan.FloorNumber == floorNumber,
                cancellationToken);
    }

    public async Task AddAsync(FloorPlan floorPlan, CancellationToken cancellationToken = default)
    {
        await _dbContext.FloorPlans.AddAsync(floorPlan, cancellationToken);
    }
}
