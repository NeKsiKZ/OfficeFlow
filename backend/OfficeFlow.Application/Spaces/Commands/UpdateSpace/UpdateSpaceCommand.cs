using MediatR;
using OfficeFlow.Application.Spaces.Dtos;

namespace OfficeFlow.Application.Spaces.Commands.UpdateSpace;

public sealed record UpdateSpaceCommand(
    Guid SpaceId,
    string Name,
    decimal? HourlyRate = null,
    decimal? MonthlySubscriptionRate = null,
    decimal? AreaSquareMeters = null,
    int? Capacity = null,
    string? SpotNumber = null,
    string? Description = null,
    string Currency = "PLN") : IRequest<SpaceDto>;
