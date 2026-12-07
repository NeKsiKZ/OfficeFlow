using OfficeFlow.Domain.Enums;

namespace OfficeFlow.Application.Services.Dtos;

public sealed record AdditionalServiceDto(
    Guid Id,
    string NameEn,
    string NamePl,
    string? DescriptionEn,
    string? DescriptionPl,
    decimal Price,
    string Currency,
    IReadOnlyList<SpaceType> ApplicableSpaceTypes);
