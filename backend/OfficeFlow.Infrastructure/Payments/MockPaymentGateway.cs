using OfficeFlow.Application.Common.Interfaces;

namespace OfficeFlow.Infrastructure.Payments;

/// <summary>
/// Mock payment provider that always succeeds (stand-in for BLIK / card PSP).
/// </summary>
public sealed class MockPaymentGateway : IPaymentGateway
{
    public Task<PaymentChargeResult> ChargeAsync(
        PaymentChargeRequest request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        return Task.FromResult(new PaymentChargeResult(Succeeded: true));
    }
}
