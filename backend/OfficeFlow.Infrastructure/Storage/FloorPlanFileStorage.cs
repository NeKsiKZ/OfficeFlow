using Microsoft.Extensions.Options;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Common.Options;

namespace OfficeFlow.Infrastructure.Storage;

public sealed class FloorPlanFileStorage : IFloorPlanFileStorage
{
    private readonly string _webRootPath;

    public FloorPlanFileStorage(IOptions<FloorPlanStorageOptions> options)
    {
        var configured = options.Value.WebRootPath;
        if (string.IsNullOrWhiteSpace(configured))
        {
            throw new InvalidOperationException(
                "FloorPlanStorage:WebRootPath must be configured.");
        }

        _webRootPath = configured;
        Directory.CreateDirectory(_webRootPath);
    }

    public async Task<string> SaveAsync(
        Guid locationId,
        int floorNumber,
        Stream content,
        string contentType,
        string fileExtension,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(content);

        var extension = NormalizeExtension(fileExtension);
        var relativeDirectory = "uploads/floor-plans";
        var absoluteDirectory = Path.Combine(_webRootPath, "uploads", "floor-plans");
        Directory.CreateDirectory(absoluteDirectory);

        var fileName = $"{locationId:N}-{floorNumber}{extension}";
        var absolutePath = Path.Combine(absoluteDirectory, fileName);

        await using (var fileStream = new FileStream(
            absolutePath,
            FileMode.Create,
            FileAccess.Write,
            FileShare.None,
            bufferSize: 81920,
            useAsync: true))
        {
            await content.CopyToAsync(fileStream, cancellationToken);
        }

        return $"{relativeDirectory}/{fileName}";
    }

    public Task DeleteIfExistsAsync(
        string relativePath,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(relativePath))
        {
            return Task.CompletedTask;
        }

        var absolutePath = Path.Combine(
            _webRootPath,
            relativePath.Replace('/', Path.DirectorySeparatorChar));

        if (File.Exists(absolutePath))
        {
            File.Delete(absolutePath);
        }

        return Task.CompletedTask;
    }

    private static string NormalizeExtension(string fileExtension)
    {
        if (string.IsNullOrWhiteSpace(fileExtension))
        {
            return ".png";
        }

        return fileExtension.StartsWith('.')
            ? fileExtension.ToLowerInvariant()
            : $".{fileExtension.ToLowerInvariant()}";
    }
}
