using FluentValidation;
using OfficeFlow.Domain.ValueObjects;

namespace OfficeFlow.Application.FloorMaps.Commands.SetSpaceMapPolygon;

public sealed class SetSpaceMapPolygonCommandValidator
    : AbstractValidator<SetSpaceMapPolygonCommand>
{
    public SetSpaceMapPolygonCommandValidator()
    {
        RuleFor(command => command.SpaceId).NotEmpty();

        RuleFor(command => command.Points)
            .NotNull()
            .Must(points =>
                points.Count >= MapPolygon.MinVertexCount &&
                points.Count <= MapPolygon.MaxVertexCount)
            .WithMessage(
                $"Polygon must have between {MapPolygon.MinVertexCount} and {MapPolygon.MaxVertexCount} points.");

        RuleForEach(command => command.Points).ChildRules(point =>
        {
            point.RuleFor(p => p.X).InclusiveBetween(0d, 1d);
            point.RuleFor(p => p.Y).InclusiveBetween(0d, 1d);
        });
    }
}
