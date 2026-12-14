using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OfficeFlow.Application.Common.Security;
using OfficeFlow.Application.Reservations.Commands.CancelReservation;
using OfficeFlow.Application.Reservations.Commands.ConfirmReservation;
using OfficeFlow.Application.Reservations.Commands.CreateReservation;
using OfficeFlow.Application.Reservations.Commands.PayReservation;
using OfficeFlow.Application.Reservations.Dtos;
using OfficeFlow.Application.Reservations.Queries.GetAllReservations;
using OfficeFlow.Application.Reservations.Queries.GetReservationsByTenant;

namespace OfficeFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public sealed class ReservationsController : ControllerBase
{
    private readonly IMediator _mediator;

    public ReservationsController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ReservationDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ReservationDto>>> Get(
        [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken)
    {
        if (User.IsInRole(Roles.Manager) && tenantId is null)
        {
            var all = await _mediator.Send(new GetAllReservationsQuery(), cancellationToken);
            return Ok(all);
        }

        if (tenantId is null)
        {
            return BadRequest(new { message = "tenantId query parameter is required." });
        }

        if (User.IsInRole(Roles.Tenant))
        {
            var actorTenantId = GetTenantIdFromClaims();
            if (actorTenantId is null || actorTenantId != tenantId)
            {
                return Forbid();
            }
        }

        var result = await _mediator.Send(
            new GetReservationsByTenantQuery(tenantId.Value),
            cancellationToken);

        return Ok(result);
    }

    [HttpPost]
    [ProducesResponseType(typeof(CreateReservationResult), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<CreateReservationResult>> Create(
        [FromBody] CreateReservationRequest request,
        CancellationToken cancellationToken)
    {
        Guid tenantId;
        if (User.IsInRole(Roles.Tenant))
        {
            var actorTenantId = GetTenantIdFromClaims();
            if (actorTenantId is null)
            {
                return Forbid();
            }

            tenantId = actorTenantId.Value;
        }
        else if (User.IsInRole(Roles.Manager))
        {
            if (request.TenantId == Guid.Empty)
            {
                return BadRequest(new { message = "TenantId is required when creating a reservation as a manager." });
            }

            tenantId = request.TenantId;
        }
        else
        {
            return Forbid();
        }

        var command = new CreateReservationCommand(
            request.SpaceId,
            tenantId,
            request.StartTime,
            request.EndTime,
            request.ServiceIds);

        var result = await _mediator.Send(command, cancellationToken);
        return Created(
            $"/api/reservations?tenantId={result.TenantId}",
            result);
    }

    [HttpPost("{id:guid}/confirm")]
    [Authorize(Roles = Roles.Manager)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Confirm(Guid id, CancellationToken cancellationToken)
    {
        await _mediator.Send(new ConfirmReservationCommand(id), cancellationToken);
        return NoContent();
    }

    [HttpPost("{id:guid}/pay")]
    [ProducesResponseType(typeof(ReservationDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<ReservationDto>> Pay(Guid id, CancellationToken cancellationToken)
    {
        var role = ResolveActorRole();
        if (role is null)
        {
            return Forbid();
        }

        var result = await _mediator.Send(
            new PayReservationCommand(id, role, GetTenantIdFromClaims()),
            cancellationToken);

        return Ok(result);
    }

    [HttpPost("{id:guid}/cancel")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Cancel(Guid id, CancellationToken cancellationToken)
    {
        var role = ResolveActorRole();
        if (role is null)
        {
            return Forbid();
        }

        await _mediator.Send(
            new CancelReservationCommand(id, role, GetTenantIdFromClaims()),
            cancellationToken);

        return NoContent();
    }

    private string? ResolveActorRole()
    {
        if (User.IsInRole(Roles.Manager))
        {
            return Roles.Manager;
        }

        if (User.IsInRole(Roles.Tenant))
        {
            return Roles.Tenant;
        }

        return null;
    }

    private Guid? GetTenantIdFromClaims()
    {
        var raw = User.FindFirstValue("tenantId");
        return Guid.TryParse(raw, out var tenantId) ? tenantId : null;
    }
}

public sealed record CreateReservationRequest(
    Guid SpaceId,
    Guid TenantId,
    DateTime StartTime,
    DateTime EndTime,
    IReadOnlyList<Guid>? ServiceIds = null);
