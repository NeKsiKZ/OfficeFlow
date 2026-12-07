using FluentValidation;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.FloorMaps.Commands.UploadFloorPlan;

public sealed class UploadFloorPlanCommandValidator : AbstractValidator<UploadFloorPlanCommand>
{
    private static readonly HashSet<string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/png",
        "image/jpeg",
        "image/jpg",
        "image/webp"
    };

    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".png",
        ".jpg",
        ".jpeg",
        ".webp"
    };

    public UploadFloorPlanCommandValidator()
    {
        RuleFor(command => command.LocationId).NotEmpty();

        RuleFor(command => command.FloorNumber)
            .InclusiveBetween(FloorPlan.MinFloorNumber, FloorPlan.MaxFloorNumber);

        RuleFor(command => command.Content)
            .NotNull();

        RuleFor(command => command.ContentType)
            .NotEmpty()
            .Must(type => AllowedContentTypes.Contains(type))
            .WithMessage("Only PNG, JPEG, and WebP floor plan images are supported.");

        RuleFor(command => command.FileExtension)
            .NotEmpty()
            .Must(ext => AllowedExtensions.Contains(Normalize(ext)))
            .WithMessage("Only .png, .jpg, .jpeg, and .webp extensions are supported.");

        RuleFor(command => command.WidthPx)
            .InclusiveBetween(1, FloorPlan.MaxImageDimensionPx);

        RuleFor(command => command.HeightPx)
            .InclusiveBetween(1, FloorPlan.MaxImageDimensionPx);
    }

    private static string Normalize(string extension) =>
        extension.StartsWith('.')
            ? extension.ToLowerInvariant()
            : $".{extension.ToLowerInvariant()}";
}
