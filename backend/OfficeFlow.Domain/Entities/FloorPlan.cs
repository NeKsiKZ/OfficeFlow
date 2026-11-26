using OfficeFlow.Domain.Common;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Domain.Entities;

/// <summary>
/// Raster floor plan image for a single campus floor.
/// </summary>
public sealed class FloorPlan : Entity
{
    public const int MinFloorNumber = Space.MinFloorNumber;
    public const int MaxFloorNumber = Space.MaxFloorNumber;
    public const int MaxImageDimensionPx = 10_000;

    public int FloorNumber { get; private set; }
    public string RelativePath { get; private set; } = null!;
    public string ContentType { get; private set; } = null!;
    public int WidthPx { get; private set; }
    public int HeightPx { get; private set; }
    public DateTime UpdatedAtUtc { get; private set; }

    private FloorPlan()
    {
    }

    public FloorPlan(
        int floorNumber,
        string relativePath,
        string contentType,
        int widthPx,
        int heightPx,
        DateTime updatedAtUtc)
        : base(Guid.NewGuid())
    {
        SetFloorNumber(floorNumber);
        ReplaceImage(relativePath, contentType, widthPx, heightPx, updatedAtUtc);
    }

    public void ReplaceImage(
        string relativePath,
        string contentType,
        int widthPx,
        int heightPx,
        DateTime updatedAtUtc)
    {
        if (string.IsNullOrWhiteSpace(relativePath))
        {
            throw new DomainException("Floor plan image path is required.");
        }

        if (string.IsNullOrWhiteSpace(contentType))
        {
            throw new DomainException("Floor plan content type is required.");
        }

        if (widthPx < 1 || widthPx > MaxImageDimensionPx)
        {
            throw new DomainException(
                $"Floor plan width must be between 1 and {MaxImageDimensionPx} px.");
        }

        if (heightPx < 1 || heightPx > MaxImageDimensionPx)
        {
            throw new DomainException(
                $"Floor plan height must be between 1 and {MaxImageDimensionPx} px.");
        }

        if (updatedAtUtc.Kind == DateTimeKind.Unspecified)
        {
            updatedAtUtc = DateTime.SpecifyKind(updatedAtUtc, DateTimeKind.Utc);
        }

        RelativePath = relativePath.Trim().Replace('\\', '/');
        ContentType = contentType.Trim().ToLowerInvariant();
        WidthPx = widthPx;
        HeightPx = heightPx;
        UpdatedAtUtc = updatedAtUtc.ToUniversalTime();
    }

    private void SetFloorNumber(int floorNumber)
    {
        if (floorNumber < MinFloorNumber || floorNumber > MaxFloorNumber)
        {
            throw new DomainException(
                $"Floor number must be between {MinFloorNumber} and {MaxFloorNumber}.");
        }

        FloorNumber = floorNumber;
    }
}
