using FluentValidation;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.FloorMaps.Queries.GetFloorMap;

public sealed class GetFloorMapQueryValidator : AbstractValidator<GetFloorMapQuery>
{
    public GetFloorMapQueryValidator()
    {
        RuleFor(query => query.LocationId).NotEmpty();

        RuleFor(query => query.FloorNumber)
            .InclusiveBetween(Space.MinFloorNumber, Space.MaxFloorNumber);

        RuleFor(query => query)
            .Must(query =>
                !query.FromUtc.HasValue ||
                !query.ToUtc.HasValue ||
                query.ToUtc.Value > query.FromUtc.Value)
            .WithMessage("Preview ToUtc must be greater than FromUtc.");
    }
}
