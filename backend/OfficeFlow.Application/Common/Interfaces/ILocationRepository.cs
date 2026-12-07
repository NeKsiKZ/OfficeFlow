using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.Common.Interfaces;

public interface ILocationRepository
{
    Task<Location?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task<Location?> GetTrackedByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task<Location?> GetByCodeAsync(string code, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Location>> GetAllAsync(
        bool? isActive = null,
        CancellationToken cancellationToken = default);

    Task<bool> HasSpacesAsync(Guid locationId, CancellationToken cancellationToken = default);

    Task<int> CountSpacesAsync(Guid locationId, CancellationToken cancellationToken = default);

    Task<IReadOnlyDictionary<Guid, int>> CountSpacesByLocationAsync(
        CancellationToken cancellationToken = default);

    Task AddAsync(Location location, CancellationToken cancellationToken = default);

    Task DeleteAsync(Location location, CancellationToken cancellationToken = default);
}
