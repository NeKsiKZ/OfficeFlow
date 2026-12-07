using FluentValidation;

namespace OfficeFlow.Application.Locations.Commands.UploadLocationImage;

public sealed class UploadLocationImageCommandValidator
    : AbstractValidator<UploadLocationImageCommand>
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

    public UploadLocationImageCommandValidator()
    {
        RuleFor(command => command.LocationId).NotEmpty();
        RuleFor(command => command.Content).NotNull();

        RuleFor(command => command.ContentType)
            .NotEmpty()
            .Must(type => AllowedContentTypes.Contains(type))
            .WithMessage("Only PNG, JPEG, and WebP location images are supported.");

        RuleFor(command => command.FileExtension)
            .NotEmpty()
            .Must(ext => AllowedExtensions.Contains(Normalize(ext)))
            .WithMessage("Only .png, .jpg, .jpeg, and .webp extensions are supported.");
    }

    private static string Normalize(string extension) =>
        extension.StartsWith('.')
            ? extension.ToLowerInvariant()
            : $".{extension.ToLowerInvariant()}";
}
