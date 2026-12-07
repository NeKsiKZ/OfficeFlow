using FluentAssertions;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Tests.Domain.Entities;

public sealed class LocationTests
{
    private static readonly DateTime Clock =
        new(2026, 10, 17, 12, 0, 0, DateTimeKind.Utc);

    [Fact]
    public void Create_NormalizesCodeAndTimestamps()
    {
        var location = new Location(
            " Main Campus ",
            " main ",
            " Warsaw ",
            " Primary site ",
            Clock);

        location.Name.Should().Be("Main Campus");
        location.Code.Should().Be("MAIN");
        location.Address.Should().Be("Warsaw");
        location.Description.Should().Be("Primary site");
        location.IsActive.Should().BeTrue();
        location.CreatedAtUtc.Should().Be(Clock);
    }

    [Fact]
    public void Create_RejectsEmptyName()
    {
        var act = () => new Location(" ", "MAIN", createdAtUtc: Clock);

        act.Should().Throw<DomainException>().WithMessage("*name*");
    }

    [Fact]
    public void Deactivate_And_Activate_ToggleFlag()
    {
        var location = new Location("Campus", "CAMP", createdAtUtc: Clock);

        location.Deactivate();
        location.IsActive.Should().BeFalse();

        location.Activate();
        location.IsActive.Should().BeTrue();
    }

    [Fact]
    public void SetImage_StoresNormalizedPath()
    {
        var location = new Location("Campus", "CAMP", createdAtUtc: Clock);

        location.SetImage(@"uploads\locations\abc.jpg");

        location.ImageRelativePath.Should().Be("uploads/locations/abc.jpg");
    }

    [Fact]
    public void ClearImage_RemovesPath()
    {
        var location = new Location("Campus", "CAMP", createdAtUtc: Clock);
        location.SetImage("uploads/locations/abc.jpg");

        location.ClearImage();

        location.ImageRelativePath.Should().BeNull();
    }

    [Fact]
    public void ConfigureFloors_SetsInclusiveRange()
    {
        var location = new Location("Campus", "CAMP", createdAtUtc: Clock);

        location.ConfigureFloors(-1, 4);

        location.MinFloorNumber.Should().Be(-1);
        location.MaxFloorNumber.Should().Be(4);
    }

    [Fact]
    public void EnsureFloorInRange_RejectsOutsideFloor()
    {
        var location = new Location(
            "Campus",
            "CAMP",
            createdAtUtc: Clock,
            minFloorNumber: 0,
            maxFloorNumber: 2);

        var act = () => location.EnsureFloorInRange(3);

        act.Should().Throw<DomainException>().WithMessage("*outside*");
    }

    [Fact]
    public void SetAutoConfirmReservations_UpdatesFlag()
    {
        var location = new Location("Campus", "CAMP", createdAtUtc: Clock);

        location.SetAutoConfirmReservations(true);

        location.AutoConfirmReservations.Should().BeTrue();
    }
}
