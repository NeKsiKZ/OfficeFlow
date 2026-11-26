using FluentValidation;

namespace OfficeFlow.Application.Spaces.Commands.UpdateSpace;

public sealed class UpdateSpaceCommandValidator : AbstractValidator<UpdateSpaceCommand>
{
    public UpdateSpaceCommandValidator()
    {
        RuleFor(command => command.SpaceId).NotEmpty();
        RuleFor(command => command.Name).NotEmpty().MaximumLength(200);
        RuleFor(command => command.Currency).NotEmpty().Length(3);

        RuleFor(command => command.HourlyRate)
            .GreaterThan(0)
            .When(command => command.HourlyRate.HasValue);

        RuleFor(command => command.MonthlySubscriptionRate)
            .GreaterThan(0)
            .When(command => command.MonthlySubscriptionRate.HasValue);

        RuleFor(command => command.AreaSquareMeters)
            .GreaterThan(0)
            .When(command => command.AreaSquareMeters.HasValue);

        RuleFor(command => command.Capacity)
            .GreaterThan(0)
            .When(command => command.Capacity.HasValue);

        RuleFor(command => command.SpotNumber)
            .MaximumLength(50)
            .When(command => !string.IsNullOrWhiteSpace(command.SpotNumber));
    }
}
