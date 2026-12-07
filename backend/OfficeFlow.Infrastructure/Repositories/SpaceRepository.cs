using Microsoft.EntityFrameworkCore;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Enums;
using OfficeFlow.Infrastructure.Persistence;

namespace OfficeFlow.Infrastructure.Repositories;

public sealed class SpaceRepository : ISpaceRepository
{
    private readonly ApplicationDbContext _dbContext;

    public SpaceRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<Space?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _dbContext.Spaces
            .AsNoTracking()
            .FirstOrDefaultAsync(space => space.Id == id, cancellationToken);
    }

    public async Task<Space?> GetTrackedByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _dbContext.Spaces
            .FirstOrDefaultAsync(space => space.Id == id, cancellationToken);
    }

    public async Task<IReadOnlyList<Space>> GetAllAsync(
        Guid? locationId = null,
        SpaceType? type = null,
        decimal? minPrice = null,
        decimal? maxPrice = null,
        decimal? minAreaSquareMeters = null,
        decimal? maxAreaSquareMeters = null,
        int? minCapacity = null,
        int? maxCapacity = null,
        CancellationToken cancellationToken = default)
    {
        var deskQuery = _dbContext.Set<Desk>().AsNoTracking().AsQueryable();
        var roomQuery = _dbContext.Set<Room>().AsNoTracking().AsQueryable();
        var parkingQuery = _dbContext.Set<ParkingSpace>().AsNoTracking().AsQueryable();

        if (locationId.HasValue)
        {
            deskQuery = deskQuery.Where(desk => desk.LocationId == locationId.Value);
            roomQuery = roomQuery.Where(room => room.LocationId == locationId.Value);
            parkingQuery = parkingQuery.Where(parking => parking.LocationId == locationId.Value);
        }

        if (minPrice.HasValue)
        {
            deskQuery = deskQuery.Where(desk => desk.HourlyRate.Amount >= minPrice.Value);
            roomQuery = roomQuery.Where(room => room.MonthlySubscriptionRate.Amount >= minPrice.Value);
            parkingQuery = parkingQuery.Where(parking => parking.HourlyRate.Amount >= minPrice.Value);
        }

        if (maxPrice.HasValue)
        {
            deskQuery = deskQuery.Where(desk => desk.HourlyRate.Amount <= maxPrice.Value);
            roomQuery = roomQuery.Where(room => room.MonthlySubscriptionRate.Amount <= maxPrice.Value);
            parkingQuery = parkingQuery.Where(parking => parking.HourlyRate.Amount <= maxPrice.Value);
        }

        if (minAreaSquareMeters.HasValue)
        {
            roomQuery = roomQuery.Where(room => room.AreaSquareMeters >= minAreaSquareMeters.Value);
        }

        if (maxAreaSquareMeters.HasValue)
        {
            roomQuery = roomQuery.Where(room => room.AreaSquareMeters <= maxAreaSquareMeters.Value);
        }

        if (minCapacity.HasValue)
        {
            roomQuery = roomQuery.Where(room => room.Capacity >= minCapacity.Value);
        }

        if (maxCapacity.HasValue)
        {
            roomQuery = roomQuery.Where(room => room.Capacity <= maxCapacity.Value);
        }

        var hasRoomSizeFilter =
            minAreaSquareMeters.HasValue ||
            maxAreaSquareMeters.HasValue ||
            minCapacity.HasValue ||
            maxCapacity.HasValue;

        return type switch
        {
            SpaceType.Desk when hasRoomSizeFilter => [],
            SpaceType.ParkingSpace when hasRoomSizeFilter => [],
            SpaceType.Desk => await deskQuery.OrderBy(space => space.Name).ToListAsync(cancellationToken),
            SpaceType.Room => await roomQuery.OrderBy(space => space.Name).ToListAsync(cancellationToken),
            SpaceType.ParkingSpace => await parkingQuery.OrderBy(space => space.Name).ToListAsync(cancellationToken),
            _ when hasRoomSizeFilter => await roomQuery.OrderBy(space => space.Name).ToListAsync(cancellationToken),
            _ => await CombineAllAsync(deskQuery, roomQuery, parkingQuery, cancellationToken)
        };
    }

    public async Task<IReadOnlyList<Space>> GetByLocationAndFloorAsync(
        Guid locationId,
        int floorNumber,
        CancellationToken cancellationToken = default)
    {
        return await _dbContext.Spaces
            .AsNoTracking()
            .Where(space => space.LocationId == locationId && space.FloorNumber == floorNumber)
            .OrderBy(space => space.Name)
            .ToListAsync(cancellationToken);
    }

    public async Task AddAsync(Space space, CancellationToken cancellationToken = default)
    {
        await _dbContext.Spaces.AddAsync(space, cancellationToken);
    }

    public Task DeleteAsync(Space space, CancellationToken cancellationToken = default)
    {
        _dbContext.Spaces.Remove(space);
        return Task.CompletedTask;
    }

    private static async Task<IReadOnlyList<Space>> CombineAllAsync(
        IQueryable<Desk> desks,
        IQueryable<Room> rooms,
        IQueryable<ParkingSpace> parkingSpaces,
        CancellationToken cancellationToken)
    {
        var deskList = await desks.ToListAsync(cancellationToken);
        var roomList = await rooms.ToListAsync(cancellationToken);
        var parkingList = await parkingSpaces.ToListAsync(cancellationToken);

        return deskList
            .Cast<Space>()
            .Concat(roomList)
            .Concat(parkingList)
            .OrderBy(space => space.Name)
            .ToList();
    }
}
