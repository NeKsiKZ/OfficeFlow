namespace OfficeFlow.Application.Common.Interfaces;

public interface IFloorPlanFileStorage
{
    /// <summary>
    /// Saves the uploaded image and returns the web-relative path
    /// (e.g. uploads/floor-plans/{locationId}-{floor}.png).
    /// </summary>
    Task<string> SaveAsync(
        Guid locationId,
        int floorNumber,
        Stream content,
        string contentType,
        string fileExtension,
        CancellationToken cancellationToken = default);

    Task DeleteIfExistsAsync(string relativePath, CancellationToken cancellationToken = default);
}
