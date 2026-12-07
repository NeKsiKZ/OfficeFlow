using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using OfficeFlow.Application.Common.Interfaces;

namespace OfficeFlow.Infrastructure.Background;

/// <summary>
/// Cancels unpaid reservations after PaymentDueAtUtc.
/// </summary>
public sealed class ReservationPaymentExpiryService : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(1);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<ReservationPaymentExpiryService> _logger;

    public ReservationPaymentExpiryService(
        IServiceScopeFactory scopeFactory,
        ILogger<ReservationPaymentExpiryService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("Reservation payment expiry background service started.");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await CancelOverdueUnpaidReservationsAsync(stoppingToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                _logger.LogError(exception, "Failed to expire unpaid reservations.");
            }

            await Task.Delay(Interval, stoppingToken);
        }
    }

    private async Task CancelOverdueUnpaidReservationsAsync(CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();
        var reservationRepository = scope.ServiceProvider.GetRequiredService<IReservationRepository>();
        var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();

        var utcNow = DateTime.UtcNow;
        var overdue = await reservationRepository.GetUnpaidPastDueAsync(utcNow, cancellationToken);

        if (overdue.Count == 0)
        {
            return;
        }

        var cancelledCount = 0;
        foreach (var reservation in overdue)
        {
            if (reservation.TryCancelIfPaymentOverdue(utcNow))
            {
                cancelledCount++;
            }
        }

        if (cancelledCount > 0)
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
            _logger.LogInformation(
                "Auto-cancelled {Count} reservation(s) after unpaid payment deadline.",
                cancelledCount);
        }
    }
}
