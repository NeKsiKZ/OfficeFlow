using FluentValidation;

namespace OfficeFlow.Application.Reservations.Commands.PayReservation;

public sealed class PayReservationCommandValidator : AbstractValidator<PayReservationCommand>
{
    public PayReservationCommandValidator()
    {
        RuleFor(command => command.Id).NotEmpty();
        RuleFor(command => command.ActorRole).NotEmpty();
    }
}
