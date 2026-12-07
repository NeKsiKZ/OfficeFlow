namespace OfficeFlow.Application.Common.Interfaces;

public interface IPaymentGateway
{
    Task<PaymentChargeResult> ChargeAsync(
        PaymentChargeRequest request,
        CancellationToken cancellationToken = default);
}

public sealed record PaymentChargeRequest(
    Guid ReservationId,
    decimal Amount,
    string Currency);

public sealed record PaymentChargeResult(
    bool Succeeded,
    string? FailureReason = null);
