using FluentValidation;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Application.Locations.Commands.UpdateLocation;

public sealed class UpdateLocationCommandValidator : AbstractValidator<UpdateLocationCommand>
{
    public UpdateLocationCommandValidator()
    {
        RuleFor(command => command.LocationId)
            .NotEmpty();

        RuleFor(command => command.Name)
            .NotEmpty()
            .MaximumLength(200);

        RuleFor(command => command.Address)
            .MaximumLength(500)
            .When(command => command.Address is not null);

        RuleFor(command => command.Description)
            .MaximumLength(1000)
            .When(command => command.Description is not null);

        RuleFor(command => command.MinFloorNumber)
            .InclusiveBetween(Space.MinFloorNumber, Space.MaxFloorNumber)
            .When(command => command.MinFloorNumber.HasValue);

        RuleFor(command => command.MaxFloorNumber)
            .InclusiveBetween(Space.MinFloorNumber, Space.MaxFloorNumber)
            .When(command => command.MaxFloorNumber.HasValue);

        RuleFor(command => command)
            .Must(command =>
                !command.MinFloorNumber.HasValue ||
                !command.MaxFloorNumber.HasValue ||
                command.MinFloorNumber.Value <= command.MaxFloorNumber.Value)
            .WithMessage("Minimum floor cannot be greater than maximum floor.");
    }
}
