using FluentAssertions;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Locations.Commands.CreateLocation;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Tests.Application.Locations.Commands;

public sealed class CreateLocationCommandHandlerTests
{
    [Fact]
    public async Task Handle_CreatesLocation_WhenCodeIsUnique()
    {
        var repository = new FakeLocationRepository();
        var unitOfWork = new FakeUnitOfWork();
        var handler = new CreateLocationCommandHandler(repository, unitOfWork);

        var result = await handler.Handle(
            new CreateLocationCommand(
                "East Wing",
                "Skrzydło Wschodnie",
                "EAST",
                "Gdańsk",
                "Secondary site",
                "Druga lokalizacja"),
            CancellationToken.None);

        result.NameEn.Should().Be("East Wing");
        result.NamePl.Should().Be("Skrzydło Wschodnie");
        result.Code.Should().Be("EAST");
        result.Address.Should().Be("Gdańsk");
        result.DescriptionEn.Should().Be("Secondary site");
        result.DescriptionPl.Should().Be("Druga lokalizacja");
        repository.Items.Should().ContainSingle(location => location.Code == "EAST");
        unitOfWork.SaveCount.Should().Be(1);
    }

    [Fact]
    public async Task Handle_RejectsDuplicateCode()
    {
        var repository = new FakeLocationRepository();
        repository.Items.Add(
            new Location("Existing", "Istniejąca", "EAST", createdAtUtc: DateTime.UtcNow));
        var handler = new CreateLocationCommandHandler(repository, new FakeUnitOfWork());

        var act = () => handler.Handle(
            new CreateLocationCommand("Other", "Inna", "east"),
            CancellationToken.None);

        await act.Should().ThrowAsync<DomainException>()
            .WithMessage("*already in use*");
    }

    private sealed class FakeUnitOfWork : IUnitOfWork
    {
        public int SaveCount { get; private set; }

        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            SaveCount++;
            return Task.FromResult(1);
        }
    }

    private sealed class FakeLocationRepository : ILocationRepository
    {
        public List<Location> Items { get; } = [];

        public Task<Location?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
            Task.FromResult(Items.FirstOrDefault(item => item.Id == id));

        public Task<Location?> GetTrackedByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
            GetByIdAsync(id, cancellationToken);

        public Task<Location?> GetByCodeAsync(string code, CancellationToken cancellationToken = default)
        {
            var normalized = code.Trim().ToUpperInvariant();
            return Task.FromResult(Items.FirstOrDefault(item => item.Code == normalized));
        }

        public Task<IReadOnlyList<Location>> GetAllAsync(
            bool? isActive = null,
            CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<Location>>(Items);

        public Task<bool> HasSpacesAsync(Guid locationId, CancellationToken cancellationToken = default) =>
            Task.FromResult(false);

        public Task<int> CountSpacesAsync(Guid locationId, CancellationToken cancellationToken = default) =>
            Task.FromResult(0);

        public Task<IReadOnlyDictionary<Guid, int>> CountSpacesByLocationAsync(
            CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyDictionary<Guid, int>>(new Dictionary<Guid, int>());

        public Task AddAsync(Location location, CancellationToken cancellationToken = default)
        {
            Items.Add(location);
            return Task.CompletedTask;
        }

        public Task DeleteAsync(Location location, CancellationToken cancellationToken = default)
        {
            Items.Remove(location);
            return Task.CompletedTask;
        }
    }
}
