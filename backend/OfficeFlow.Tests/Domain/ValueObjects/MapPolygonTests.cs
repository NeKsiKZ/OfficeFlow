using FluentAssertions;
using OfficeFlow.Domain.Exceptions;
using OfficeFlow.Domain.ValueObjects;

namespace OfficeFlow.Tests.Domain.ValueObjects;

public sealed class MapPolygonTests
{
    [Fact]
    public void Constructor_ValidPoints_CreatesPolygon()
    {
        var polygon = new MapPolygon(
        [
            new MapPoint(0.1, 0.1),
            new MapPoint(0.5, 0.1),
            new MapPoint(0.5, 0.5)
        ]);

        polygon.Points.Should().HaveCount(3);
    }

    [Fact]
    public void Constructor_TooFewPoints_Throws()
    {
        var act = () => new MapPolygon(
        [
            new MapPoint(0.1, 0.1),
            new MapPoint(0.5, 0.1)
        ]);

        act.Should().Throw<DomainException>();
    }

    [Fact]
    public void MapPoint_OutOfRange_Throws()
    {
        var act = () => new MapPoint(1.2, 0.5);

        act.Should().Throw<DomainException>();
    }
}
