using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Enums;

namespace OfficeFlow.Application.Common.Interfaces;

public interface ISpaceRepository
{
    Task<Space?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task<Space?> GetTrackedByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Space>> GetAllAsync(
        Guid? locationId = null,
        SpaceType? type = null,
        decimal? minPrice = null,
        decimal? maxPrice = null,
        decimal? minAreaSquareMeters = null,
        decimal? maxAreaSquareMeters = null,
        int? minCapacity = null,
        int? maxCapacity = null,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Space>> GetByLocationAndFloorAsync(
        Guid locationId,
        int floorNumber,
        CancellationToken cancellationToken = default);

    Task AddAsync(Space space, CancellationToken cancellationToken = default);

    Task DeleteAsync(Space space, CancellationToken cancellationToken = default);
}
