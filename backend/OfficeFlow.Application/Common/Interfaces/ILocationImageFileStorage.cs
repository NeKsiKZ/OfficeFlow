namespace OfficeFlow.Application.Common.Interfaces;

public interface ILocationImageFileStorage
{
    Task<string> SaveAsync(
        Guid locationId,
        Stream content,
        string contentType,
        string fileExtension,
        CancellationToken cancellationToken = default);

    Task DeleteIfExistsAsync(string relativePath, CancellationToken cancellationToken = default);
}
