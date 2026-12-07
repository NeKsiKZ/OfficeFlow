using Microsoft.EntityFrameworkCore;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Infrastructure.Persistence;

namespace OfficeFlow.Infrastructure.Repositories;

public sealed class LocationRepository : ILocationRepository
{
    private readonly ApplicationDbContext _dbContext;

    public LocationRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<Location?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _dbContext.Locations
            .AsNoTracking()
            .FirstOrDefaultAsync(location => location.Id == id, cancellationToken);
    }

    public async Task<Location?> GetTrackedByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        return await _dbContext.Locations
            .FirstOrDefaultAsync(location => location.Id == id, cancellationToken);
    }

    public async Task<Location?> GetByCodeAsync(
        string code,
        CancellationToken cancellationToken = default)
    {
        var normalized = code.Trim().ToUpperInvariant();
        return await _dbContext.Locations
            .AsNoTracking()
            .FirstOrDefaultAsync(location => location.Code == normalized, cancellationToken);
    }

    public async Task<IReadOnlyList<Location>> GetAllAsync(
        bool? isActive = null,
        CancellationToken cancellationToken = default)
    {
        var query = _dbContext.Locations.AsNoTracking().AsQueryable();

        if (isActive.HasValue)
        {
            query = query.Where(location => location.IsActive == isActive.Value);
        }

        return await query
            .OrderBy(location => location.NameEn)
            .ToListAsync(cancellationToken);
    }

    public async Task<bool> HasSpacesAsync(
        Guid locationId,
        CancellationToken cancellationToken = default)
    {
        return await _dbContext.Spaces
            .AsNoTracking()
            .AnyAsync(space => space.LocationId == locationId, cancellationToken);
    }

    public async Task<int> CountSpacesAsync(
        Guid locationId,
        CancellationToken cancellationToken = default)
    {
        return await _dbContext.Spaces
            .AsNoTracking()
            .CountAsync(space => space.LocationId == locationId, cancellationToken);
    }

    public async Task<IReadOnlyDictionary<Guid, int>> CountSpacesByLocationAsync(
        CancellationToken cancellationToken = default)
    {
        var rows = await _dbContext.Spaces
            .AsNoTracking()
            .GroupBy(space => space.LocationId)
            .Select(group => new { LocationId = group.Key, Count = group.Count() })
            .ToListAsync(cancellationToken);

        return rows.ToDictionary(row => row.LocationId, row => row.Count);
    }

    public async Task AddAsync(Location location, CancellationToken cancellationToken = default)
    {
        await _dbContext.Locations.AddAsync(location, cancellationToken);
    }

    public Task DeleteAsync(Location location, CancellationToken cancellationToken = default)
    {
        _dbContext.Locations.Remove(location);
        return Task.CompletedTask;
    }
}
