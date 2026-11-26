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

    public async Task<FloorPlan?> GetByFloorNumberAsync(
        int floorNumber,
        CancellationToken cancellationToken = default)
    {
        return await _dbContext.FloorPlans
            .AsNoTracking()
            .FirstOrDefaultAsync(plan => plan.FloorNumber == floorNumber, cancellationToken);
    }

    public async Task<FloorPlan?> GetTrackedByFloorNumberAsync(
        int floorNumber,
        CancellationToken cancellationToken = default)
    {
        return await _dbContext.FloorPlans
            .FirstOrDefaultAsync(plan => plan.FloorNumber == floorNumber, cancellationToken);
    }

    public async Task AddAsync(FloorPlan floorPlan, CancellationToken cancellationToken = default)
    {
        await _dbContext.FloorPlans.AddAsync(floorPlan, cancellationToken);
    }
}
