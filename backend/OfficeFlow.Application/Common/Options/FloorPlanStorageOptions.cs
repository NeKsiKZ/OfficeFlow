namespace OfficeFlow.Application.Common.Options;

public sealed class FloorPlanStorageOptions
{
    public const string SectionName = "FloorPlanStorage";

    /// <summary>
    /// Absolute path to the web root that serves static uploads.
    /// </summary>
    public string WebRootPath { get; set; } = string.Empty;

    public long MaxUploadBytes { get; set; } = 15 * 1024 * 1024;
}
