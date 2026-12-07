using MediatR;
using OfficeFlow.Application.Common.Exceptions;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Exceptions;
using OfficeFlow.Domain.ValueObjects;

namespace OfficeFlow.Application.Reservations.Commands.CreateReservation;

public sealed class CreateReservationCommandHandler
    : IRequestHandler<CreateReservationCommand, CreateReservationResult>
{
    private readonly ISpaceRepository _spaceRepository;
    private readonly ITenantRepository _tenantRepository;
    private readonly IReservationRepository _reservationRepository;
    private readonly IAdditionalServiceRepository _serviceRepository;
    private readonly ILocationRepository _locationRepository;
    private readonly IUnitOfWork _unitOfWork;

    public CreateReservationCommandHandler(
        ISpaceRepository spaceRepository,
        ITenantRepository tenantRepository,
        IReservationRepository reservationRepository,
        IAdditionalServiceRepository serviceRepository,
        ILocationRepository locationRepository,
        IUnitOfWork unitOfWork)
    {
        _spaceRepository = spaceRepository;
        _tenantRepository = tenantRepository;
        _reservationRepository = reservationRepository;
        _serviceRepository = serviceRepository;
        _locationRepository = locationRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<CreateReservationResult> Handle(
        CreateReservationCommand request,
        CancellationToken cancellationToken)
    {
        var space = await _spaceRepository.GetByIdAsync(request.SpaceId, cancellationToken)
            ?? throw new NotFoundException(nameof(Space), request.SpaceId);

        var tenant = await _tenantRepository.GetByIdAsync(request.TenantId, cancellationToken)
            ?? throw new NotFoundException(nameof(Tenant), request.TenantId);

        var serviceIds = request.ServiceIds?.Distinct().ToList() ?? [];
        var services = serviceIds.Count == 0
            ? []
            : await _serviceRepository.GetByIdsAsync(serviceIds, cancellationToken);

        if (services.Count != serviceIds.Count)
        {
            var foundIds = services.Select(service => service.Id).ToHashSet();
            var missingId = serviceIds.First(id => !foundIds.Contains(id));
            throw new NotFoundException(nameof(AdditionalService), missingId);
        }

        var period = new DateRange(request.StartTime, request.EndTime);

        var overlapping = await _reservationRepository.GetActiveOverlappingForSpacesAsync(
            [space.Id],
            period.StartUtc,
            period.EndUtc,
            cancellationToken);

        if (overlapping.Count > 0)
        {
            throw new DomainException(
                "This space is not available for the selected period.");
        }

        var reservation = new Reservation(tenant, space, period, services);

        var location = await _locationRepository.GetByIdAsync(space.LocationId, cancellationToken);
        if (location?.AutoConfirmReservations == true)
        {
            reservation.Confirm();
        }

        await _reservationRepository.AddAsync(reservation, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return new CreateReservationResult(
            reservation.Id,
            reservation.SpaceId,
            reservation.TenantId,
            reservation.Period.StartUtc,
            reservation.Period.EndUtc,
            reservation.TotalCost.Amount,
            reservation.TotalCost.Currency,
            reservation.Status,
            reservation.PaymentStatus,
            reservation.PaymentDueAtUtc,
            reservation.PaidAtUtc);
    }
}
