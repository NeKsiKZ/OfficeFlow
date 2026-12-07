using MediatR;

namespace OfficeFlow.Application.Locations.Commands.DeleteLocation;

public sealed record DeleteLocationCommand(Guid LocationId) : IRequest;
