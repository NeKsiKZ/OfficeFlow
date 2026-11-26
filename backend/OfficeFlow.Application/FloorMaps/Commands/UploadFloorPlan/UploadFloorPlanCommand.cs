using MediatR;
using OfficeFlow.Application.FloorMaps.Dtos;

namespace OfficeFlow.Application.FloorMaps.Commands.UploadFloorPlan;

public sealed record UploadFloorPlanCommand(
    int FloorNumber,
    Stream Content,
    string ContentType,
    string FileExtension,
    int WidthPx,
    int HeightPx) : IRequest<FloorPlanDto>;
