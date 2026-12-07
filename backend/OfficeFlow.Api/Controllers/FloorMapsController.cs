using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using OfficeFlow.Application.Common.Options;
using OfficeFlow.Application.Common.Security;
using OfficeFlow.Application.FloorMaps.Commands.ClearSpaceMapPolygon;
using OfficeFlow.Application.FloorMaps.Commands.SetSpaceMapPolygon;
using OfficeFlow.Application.FloorMaps.Commands.UploadFloorPlan;
using OfficeFlow.Application.FloorMaps.Dtos;
using OfficeFlow.Application.FloorMaps.Queries.GetFloorMap;

namespace OfficeFlow.Api.Controllers;

[ApiController]
[Route("api")]
[Authorize]
public sealed class FloorMapsController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly FloorPlanStorageOptions _storageOptions;

    public FloorMapsController(
        IMediator mediator,
        IOptions<FloorPlanStorageOptions> storageOptions)
    {
        _mediator = mediator;
        _storageOptions = storageOptions.Value;
    }

    [HttpGet("locations/{locationId:guid}/floor-maps/{floorNumber:int}")]
    [ProducesResponseType(typeof(FloorMapDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<FloorMapDto>> GetFloorMap(
        Guid locationId,
        int floorNumber,
        [FromQuery] DateTime? fromUtc,
        [FromQuery] DateTime? toUtc,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new GetFloorMapQuery(locationId, floorNumber, fromUtc, toUtc),
            cancellationToken);

        return Ok(result);
    }

    [HttpPost("locations/{locationId:guid}/floor-plans/{floorNumber:int}")]
    [Authorize(Roles = Roles.Manager)]
    [RequestSizeLimit(20 * 1024 * 1024)]
    [ProducesResponseType(typeof(FloorPlanDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<FloorPlanDto>> UploadFloorPlan(
        Guid locationId,
        int floorNumber,
        IFormFile file,
        [FromForm] int widthPx,
        [FromForm] int heightPx,
        CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return BadRequest(new { message = "Floor plan file is required." });
        }

        if (file.Length > _storageOptions.MaxUploadBytes)
        {
            return BadRequest(new
            {
                message = $"Floor plan file exceeds the {_storageOptions.MaxUploadBytes} byte limit."
            });
        }

        var extension = Path.GetExtension(file.FileName);
        await using var stream = file.OpenReadStream();

        var result = await _mediator.Send(
            new UploadFloorPlanCommand(
                locationId,
                floorNumber,
                stream,
                file.ContentType,
                extension,
                widthPx,
                heightPx),
            cancellationToken);

        return Ok(result);
    }

    [HttpPut("spaces/{spaceId:guid}/map-polygon")]
    [Authorize(Roles = Roles.Manager)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetMapPolygon(
        Guid spaceId,
        [FromBody] SetMapPolygonRequest request,
        CancellationToken cancellationToken)
    {
        await _mediator.Send(
            new SetSpaceMapPolygonCommand(spaceId, request.Points),
            cancellationToken);

        return NoContent();
    }

    [HttpDelete("spaces/{spaceId:guid}/map-polygon")]
    [Authorize(Roles = Roles.Manager)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ClearMapPolygon(
        Guid spaceId,
        CancellationToken cancellationToken)
    {
        await _mediator.Send(new ClearSpaceMapPolygonCommand(spaceId), cancellationToken);
        return NoContent();
    }
}

public sealed record SetMapPolygonRequest(IReadOnlyList<MapPointDto> Points);
