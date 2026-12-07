using FluentAssertions;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.ValueObjects;
using OfficeFlow.Tests.Common;

namespace OfficeFlow.Tests.Domain.Entities;

public sealed class SpaceMapPolygonTests
{
    [Fact]
    public void SetMapPolygon_PersistsVertices()
    {
        var desk = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId, floorNumber: 1);
        var polygon = new MapPolygon(
        [
            new MapPoint(0.1, 0.1),
            new MapPoint(0.4, 0.1),
            new MapPoint(0.4, 0.4)
        ]);

        desk.SetMapPolygon(polygon);

        desk.MapPolygon.Should().NotBeNull();
        desk.MapPolygon!.Points.Should().HaveCount(3);
    }

    [Fact]
    public void SetFloorNumber_ClearsPolygonWhenFloorChanges()
    {
        var desk = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId, floorNumber: 1);
        desk.SetMapPolygon(new MapPolygon(
        [
            new MapPoint(0.1, 0.1),
            new MapPoint(0.4, 0.1),
            new MapPoint(0.4, 0.4)
        ]));

        desk.SetFloorNumber(0);

        desk.FloorNumber.Should().Be(0);
        desk.MapPolygon.Should().BeNull();
    }

    [Fact]
    public void ClearMapPolygon_RemovesShape()
    {
        var desk = new Desk("Desk A", "D-A", new Money(50m), TestIds.LocationId, floorNumber: 1);
        desk.SetMapPolygon(new MapPolygon(
        [
            new MapPoint(0.1, 0.1),
            new MapPoint(0.4, 0.1),
            new MapPoint(0.4, 0.4)
        ]));

        desk.ClearMapPolygon();

        desk.MapPolygon.Should().BeNull();
    }
}
