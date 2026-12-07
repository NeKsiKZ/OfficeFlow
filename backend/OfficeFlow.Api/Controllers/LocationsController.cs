using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using OfficeFlow.Application.Common.Options;
using OfficeFlow.Application.Common.Security;
using OfficeFlow.Application.Locations.Commands.CreateLocation;
using OfficeFlow.Application.Locations.Commands.DeleteLocation;
using OfficeFlow.Application.Locations.Commands.UpdateLocation;
using OfficeFlow.Application.Locations.Commands.UploadLocationImage;
using OfficeFlow.Application.Locations.Dtos;
using OfficeFlow.Application.Locations.Queries.GetLocationById;
using OfficeFlow.Application.Locations.Queries.GetLocations;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public sealed class LocationsController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly FloorPlanStorageOptions _storageOptions;

    public LocationsController(
        IMediator mediator,
        IOptions<FloorPlanStorageOptions> storageOptions)
    {
        _mediator = mediator;
        _storageOptions = storageOptions.Value;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<LocationDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<LocationDto>>> GetAll(
        [FromQuery] bool? isActive,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetLocationsQuery(isActive), cancellationToken);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(LocationDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<LocationDto>> GetById(
        Guid id,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetLocationByIdQuery(id), cancellationToken);
        return Ok(result);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Manager)]
    [ProducesResponseType(typeof(LocationDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<LocationDto>> Create(
        [FromBody] CreateLocationRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new CreateLocationCommand(
                request.NameEn,
                request.NamePl,
                request.Code,
                request.Address,
                request.DescriptionEn,
                request.DescriptionPl,
                request.MinFloorNumber,
                request.MaxFloorNumber,
                request.AutoConfirmReservations),
            cancellationToken);

        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = Roles.Manager)]
    [ProducesResponseType(typeof(LocationDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<LocationDto>> Update(
        Guid id,
        [FromBody] UpdateLocationRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new UpdateLocationCommand(
                id,
                request.NameEn,
                request.NamePl,
                request.Address,
                request.DescriptionEn,
                request.DescriptionPl,
                request.IsActive,
                request.MinFloorNumber,
                request.MaxFloorNumber,
                request.AutoConfirmReservations),
            cancellationToken);

        return Ok(result);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = Roles.Manager)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await _mediator.Send(new DeleteLocationCommand(id), cancellationToken);
        return NoContent();
    }

    [HttpPost("{id:guid}/image")]
    [Authorize(Roles = Roles.Manager)]
    [RequestSizeLimit(20 * 1024 * 1024)]
    [ProducesResponseType(typeof(LocationDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<LocationDto>> UploadImage(
        Guid id,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return BadRequest(new { message = "Location image file is required." });
        }

        if (file.Length > _storageOptions.MaxUploadBytes)
        {
            return BadRequest(new
            {
                message = $"Location image exceeds the {_storageOptions.MaxUploadBytes} byte limit."
            });
        }

        var extension = Path.GetExtension(file.FileName);
        await using var stream = file.OpenReadStream();

        var result = await _mediator.Send(
            new UploadLocationImageCommand(
                id,
                stream,
                file.ContentType,
                extension),
            cancellationToken);

        return Ok(result);
    }
}

public sealed record CreateLocationRequest(
    string NameEn,
    string NamePl,
    string Code,
    string? Address = null,
    string? DescriptionEn = null,
    string? DescriptionPl = null,
    int MinFloorNumber = Location.DefaultMinFloorNumber,
    int MaxFloorNumber = Location.DefaultMaxFloorNumber,
    bool AutoConfirmReservations = false);

public sealed record UpdateLocationRequest(
    string NameEn,
    string NamePl,
    string? Address = null,
    string? DescriptionEn = null,
    string? DescriptionPl = null,
    bool IsActive = true,
    int? MinFloorNumber = null,
    int? MaxFloorNumber = null,
    bool? AutoConfirmReservations = null);
