using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Domain.ValueObjects;

/// <summary>
/// Normalized floor-plan coordinate in image space (0–1 inclusive).
/// </summary>
public sealed class MapPoint : IEquatable<MapPoint>
{
    public double X { get; private set; }
    public double Y { get; private set; }

    private MapPoint()
    {
    }

    public MapPoint(double x, double y)
    {
        if (double.IsNaN(x) || double.IsInfinity(x) || x < 0d || x > 1d)
        {
            throw new DomainException("Map point X must be a finite number between 0 and 1.");
        }

        if (double.IsNaN(y) || double.IsInfinity(y) || y < 0d || y > 1d)
        {
            throw new DomainException("Map point Y must be a finite number between 0 and 1.");
        }

        X = x;
        Y = y;
    }

    public bool Equals(MapPoint? other) =>
        other is not null &&
        X.Equals(other.X) &&
        Y.Equals(other.Y);

    public override bool Equals(object? obj) => Equals(obj as MapPoint);

    public override int GetHashCode() => HashCode.Combine(X, Y);
}
