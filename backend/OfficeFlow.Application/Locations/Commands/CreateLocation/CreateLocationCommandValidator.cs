using FluentValidation;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.Locations.Commands.CreateLocation;

public sealed class CreateLocationCommandValidator : AbstractValidator<CreateLocationCommand>
{
    public CreateLocationCommandValidator()
    {
        RuleFor(command => command.Name)
            .NotEmpty()
            .MaximumLength(200);

        RuleFor(command => command.Code)
            .NotEmpty()
            .MaximumLength(50);

        RuleFor(command => command.Address)
            .MaximumLength(500)
            .When(command => command.Address is not null);

        RuleFor(command => command.Description)
            .MaximumLength(1000)
            .When(command => command.Description is not null);

        RuleFor(command => command.MinFloorNumber)
            .InclusiveBetween(Space.MinFloorNumber, Space.MaxFloorNumber);

        RuleFor(command => command.MaxFloorNumber)
            .InclusiveBetween(Space.MinFloorNumber, Space.MaxFloorNumber)
            .GreaterThanOrEqualTo(command => command.MinFloorNumber);
    }
}
