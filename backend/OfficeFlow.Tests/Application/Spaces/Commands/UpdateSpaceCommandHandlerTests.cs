using FluentAssertions;
using Moq;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Spaces.Commands.UpdateSpace;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.ValueObjects;
using OfficeFlow.Tests.Common;

namespace OfficeFlow.Tests.Application.Spaces.Commands;

public sealed class UpdateSpaceCommandHandlerTests
{
    private readonly Mock<ISpaceRepository> _spaces = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();

    [Fact]
    public async Task Handle_Desk_UpdatesNameAndRate()
    {
        var desk = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId, floorNumber: 1);
        _spaces
            .Setup(repo => repo.GetTrackedByIdAsync(desk.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(desk);

        var handler = new UpdateSpaceCommandHandler(_spaces.Object, _unitOfWork.Object);

        var result = await handler.Handle(
            new UpdateSpaceCommand(desk.Id, "Desk A2", HourlyRate: 55m),
            CancellationToken.None);

        result.Name.Should().Be("Desk A2");
        result.HourlyRate.Should().Be(55m);
        desk.Name.Should().Be("Desk A2");
        desk.HourlyRate.Amount.Should().Be(55m);
        _unitOfWork.Verify(
            uow => uow.SaveChangesAsync(It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Handle_Room_UpdatesDetails()
    {
        var room = new Room("Room 1", "R-1", new Money(3000m), 20m, 4, TestIds.LocationId, floorNumber: 1);
        _spaces
            .Setup(repo => repo.GetTrackedByIdAsync(room.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);

        var handler = new UpdateSpaceCommandHandler(_spaces.Object, _unitOfWork.Object);

        var result = await handler.Handle(
            new UpdateSpaceCommand(
                room.Id,
                "Cabinet 1",
                MonthlySubscriptionRate: 3200m,
                AreaSquareMeters: 22m,
                Capacity: 5),
            CancellationToken.None);

        result.Name.Should().Be("Cabinet 1");
        result.MonthlySubscriptionRate.Should().Be(3200m);
        result.AreaSquareMeters.Should().Be(22m);
        result.Capacity.Should().Be(5);
    }
}
