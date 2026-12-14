using FluentAssertions;
using OfficeFlow.Application.Spaces;
using OfficeFlow.Domain.Enums;

namespace OfficeFlow.Tests.Application.Spaces;

public sealed class PresentationSpaceSeedPlannerTests
{
    [Fact]
    public void ShouldSeedLocation_NovolifeByCode_ReturnsFalse()
    {
        PresentationSpaceSeedPlanner
            .ShouldSeedLocation("THAI", "Novolife Headquarters Office", hasExistingSpaces: false)
            .Should()
            .BeFalse();
    }

    [Fact]
    public void ShouldSeedLocation_NovolifeByName_ReturnsFalse()
    {
        PresentationSpaceSeedPlanner
            .ShouldSeedLocation("OTHER", "Novolife Headquarters Office", hasExistingSpaces: false)
            .Should()
            .BeFalse();
    }

    [Fact]
    public void ShouldSeedLocation_ExistingSpaces_ReturnsFalse()
    {
        PresentationSpaceSeedPlanner
            .ShouldSeedLocation("INDO", "CMM (H)Office", hasExistingSpaces: true)
            .Should()
            .BeFalse();
    }

    [Fact]
    public void ShouldSeedLocation_EligibleBuilding_ReturnsTrue()
    {
        PresentationSpaceSeedPlanner
            .ShouldSeedLocation("INDO", "CMM (H)Office", hasExistingSpaces: false)
            .Should()
            .BeTrue();
    }

    [Theory]
    [InlineData("INDO")]
    [InlineData("CHINA")]
    [InlineData("BRAZI")]
    [InlineData("JAPAN")]
    [InlineData("ANDOR")]
    public void ResolveTotalCount_IsWithinInclusiveRange(string code)
    {
        var total = PresentationSpaceSeedPlanner.ResolveTotalCount(code);

        total.Should().BeInRange(
            PresentationSpaceSeedPlanner.MinSpacesPerLocation,
            PresentationSpaceSeedPlanner.MaxSpacesPerLocation);
    }

    [Fact]
    public void ResolveTotalCount_SameCode_IsDeterministic()
    {
        var first = PresentationSpaceSeedPlanner.ResolveTotalCount("INDO");
        var second = PresentationSpaceSeedPlanner.ResolveTotalCount("INDO");

        first.Should().Be(second);
    }

    [Theory]
    [InlineData(10)]
    [InlineData(25)]
    [InlineData(50)]
    public void SplitByType_SumEqualsTotal_AndEachTypeAtLeastOne(int total)
    {
        var (desks, rooms, parking) = PresentationSpaceSeedPlanner.SplitByType(total);

        (desks + rooms + parking).Should().Be(total);
        desks.Should().BeGreaterThanOrEqualTo(1);
        rooms.Should().BeGreaterThanOrEqualTo(1);
        parking.Should().BeGreaterThanOrEqualTo(1);
    }

    [Fact]
    public void ResolveFloorNumber_Parking_UsesMinFloor()
    {
        PresentationSpaceSeedPlanner
            .ResolveFloorNumber(SpaceType.ParkingSpace, index: 3, minFloorNumber: 0, maxFloorNumber: 7)
            .Should()
            .Be(0);
    }

    [Fact]
    public void ResolveFloorNumber_Desk_StaysWithinRange()
    {
        for (var index = 0; index < 20; index++)
        {
            var floor = PresentationSpaceSeedPlanner.ResolveFloorNumber(
                SpaceType.Desk,
                index,
                minFloorNumber: 0,
                maxFloorNumber: 2);

            floor.Should().BeInRange(0, 2);
        }
    }
}
