using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Domain.ValueObjects;

/// <summary>
/// Closed polygon on a floor plan, stored as ordered normalized vertices.
/// </summary>
public sealed class MapPolygon : IEquatable<MapPolygon>
{
    public const int MinVertexCount = 3;
    public const int MaxVertexCount = 256;

    private readonly List<MapPoint> _points = [];

    public IReadOnlyList<MapPoint> Points => _points;

    private MapPolygon()
    {
    }

    public MapPolygon(IEnumerable<MapPoint> points)
    {
        ArgumentNullException.ThrowIfNull(points);

        var list = points.ToList();
        if (list.Count < MinVertexCount || list.Count > MaxVertexCount)
        {
            throw new DomainException(
                $"Map polygon must have between {MinVertexCount} and {MaxVertexCount} vertices.");
        }

        if (list.Any(point => point is null))
        {
            throw new DomainException("Map polygon vertices cannot be null.");
        }

        _points.AddRange(list);
    }

    public bool Equals(MapPolygon? other)
    {
        if (other is null || other._points.Count != _points.Count)
        {
            return false;
        }

        for (var i = 0; i < _points.Count; i++)
        {
            if (!_points[i].Equals(other._points[i]))
            {
                return false;
            }
        }

        return true;
    }

    public override bool Equals(object? obj) => Equals(obj as MapPolygon);

    public override int GetHashCode()
    {
        var hash = new HashCode();
        foreach (var point in _points)
        {
            hash.Add(point);
        }

        return hash.ToHashCode();
    }
}
