using MediatR;
using OfficeFlow.Domain.Enums;

namespace OfficeFlow.Application.Services.Commands.CreateService;

public sealed record CreateServiceCommand(
    string NameEn,
    string NamePl,
    decimal Price,
    IReadOnlyList<SpaceType> ApplicableSpaceTypes,
    string? DescriptionEn = null,
    string? DescriptionPl = null,
    string Currency = "PLN") : IRequest<CreateServiceResult>;
