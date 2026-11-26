using MediatR;
using OfficeFlow.Application.Common.Exceptions;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Spaces.Dtos;
using OfficeFlow.Application.Spaces.Mappings;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Exceptions;
using OfficeFlow.Domain.ValueObjects;

namespace OfficeFlow.Application.Spaces.Commands.UpdateSpace;

public sealed class UpdateSpaceCommandHandler : IRequestHandler<UpdateSpaceCommand, SpaceDto>
{
    private readonly ISpaceRepository _spaceRepository;
    private readonly IUnitOfWork _unitOfWork;

    public UpdateSpaceCommandHandler(
        ISpaceRepository spaceRepository,
        IUnitOfWork unitOfWork)
    {
        _spaceRepository = spaceRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<SpaceDto> Handle(
        UpdateSpaceCommand request,
        CancellationToken cancellationToken)
    {
        var space = await _spaceRepository.GetTrackedByIdAsync(
            request.SpaceId,
            cancellationToken)
            ?? throw new NotFoundException(nameof(Space), request.SpaceId);

        space.Rename(request.Name);
        space.UpdateDescription(request.Description);

        switch (space)
        {
            case Desk desk:
                if (!request.HourlyRate.HasValue)
                {
                    throw new DomainException("Desk hourly rate is required.");
                }

                desk.SetHourlyRate(new Money(request.HourlyRate.Value, request.Currency));
                break;

            case Room room:
                if (!request.MonthlySubscriptionRate.HasValue)
                {
                    throw new DomainException("Room monthly subscription rate is required.");
                }

                if (!request.AreaSquareMeters.HasValue || !request.Capacity.HasValue)
                {
                    throw new DomainException("Room area and capacity are required.");
                }

                room.SetMonthlySubscriptionRate(
                    new Money(request.MonthlySubscriptionRate.Value, request.Currency));
                room.SetArea(request.AreaSquareMeters.Value);
                room.SetCapacity(request.Capacity.Value);
                break;

            case ParkingSpace parking:
                if (!request.HourlyRate.HasValue)
                {
                    throw new DomainException("Parking hourly rate is required.");
                }

                if (string.IsNullOrWhiteSpace(request.SpotNumber))
                {
                    throw new DomainException("Parking spot number is required.");
                }

                parking.SetHourlyRate(new Money(request.HourlyRate.Value, request.Currency));
                parking.SetSpotNumber(request.SpotNumber);
                break;

            default:
                throw new DomainException($"Unsupported space type '{space.GetType().Name}'.");
        }

        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return space.ToDto();
    }
}
