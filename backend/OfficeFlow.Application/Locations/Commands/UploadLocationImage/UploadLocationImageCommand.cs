using MediatR;
using OfficeFlow.Application.Locations.Dtos;

namespace OfficeFlow.Application.Locations.Commands.UploadLocationImage;

public sealed record UploadLocationImageCommand(
    Guid LocationId,
    Stream Content,
    string ContentType,
    string FileExtension) : IRequest<LocationDto>;
