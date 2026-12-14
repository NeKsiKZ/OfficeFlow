using FluentAssertions;
using Microsoft.Extensions.Options;
using Moq;
using OfficeFlow.Application.Auth.Commands.Login;
using OfficeFlow.Application.Common.Exceptions;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Common.Options;
using OfficeFlow.Application.Common.Security;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Tests.Application.Auth.Commands;

public sealed class LoginCommandHandlerTests
{
    private readonly Mock<ITenantRepository> _tenantRepository = new();
    private readonly Mock<IJwtTokenService> _jwtTokenService = new();

    private LoginCommandHandler CreateHandler(JwtSettings? settings = null)
    {
        var jwtSettings = settings ?? new JwtSettings
        {
            ManagerEmail = "admin@officeflow.com",
            DemoPassword = "Password123",
            ExpirationMinutes = 60
        };

        return new LoginCommandHandler(
            _tenantRepository.Object,
            _jwtTokenService.Object,
            Options.Create(jwtSettings));
    }

    [Fact]
    public async Task Handle_ManagerWithValidPassword_ReturnsManagerToken()
    {
        _jwtTokenService
            .Setup(service => service.GenerateToken(
                "manager",
                "admin@officeflow.com",
                Roles.Manager,
                null,
                It.IsAny<DateTime?>()))
            .Returns("manager-token");

        var handler = CreateHandler();

        var result = await handler.Handle(
            new LoginCommand("admin@officeflow.com", "Password123"),
            CancellationToken.None);

        result.Token.Should().Be("manager-token");
        result.Role.Should().Be(Roles.Manager);
        result.Email.Should().Be("admin@officeflow.com");
        result.TenantId.Should().BeNull();
    }

    [Fact]
    public async Task Handle_TenantWithValidPassword_ReturnsTenantToken()
    {
        var tenant = new Tenant("Jan", "Kowalski", "jan@officeflow.com");

        _tenantRepository
            .Setup(repository => repository.GetByEmailAsync("jan@officeflow.com", It.IsAny<CancellationToken>()))
            .ReturnsAsync(tenant);

        _jwtTokenService
            .Setup(service => service.GenerateToken(
                tenant.Id.ToString(),
                tenant.Email,
                Roles.Tenant,
                tenant.Id,
                It.IsAny<DateTime?>()))
            .Returns("tenant-token");

        var handler = CreateHandler();

        var result = await handler.Handle(
            new LoginCommand("jan@officeflow.com", "Password123"),
            CancellationToken.None);

        result.Token.Should().Be("tenant-token");
        result.Role.Should().Be(Roles.Tenant);
        result.TenantId.Should().Be(tenant.Id);
    }

    [Fact]
    public async Task Handle_WrongPassword_ThrowsUnauthorizedAccessException()
    {
        var handler = CreateHandler();

        var act = () => handler.Handle(
            new LoginCommand("admin@officeflow.com", "WrongPassword"),
            CancellationToken.None);

        await act.Should().ThrowAsync<UnauthorizedAccessException>()
            .WithMessage("Invalid email or password.");
    }

    [Fact]
    public async Task Handle_UnknownTenant_ThrowsNotFoundException()
    {
        _tenantRepository
            .Setup(repository => repository.GetByEmailAsync("missing@officeflow.com", It.IsAny<CancellationToken>()))
            .ReturnsAsync((Tenant?)null);

        var handler = CreateHandler();

        var act = () => handler.Handle(
            new LoginCommand("missing@officeflow.com", "Password123"),
            CancellationToken.None);

        await act.Should().ThrowAsync<NotFoundException>();
    }

    [Fact]
    public async Task Handle_InactiveTenant_ThrowsUnauthorizedAccessException()
    {
        var tenant = new Tenant("Anna", "Nowak", "anna@officeflow.com");
        tenant.Deactivate();

        _tenantRepository
            .Setup(repository => repository.GetByEmailAsync("anna@officeflow.com", It.IsAny<CancellationToken>()))
            .ReturnsAsync(tenant);

        var handler = CreateHandler();

        var act = () => handler.Handle(
            new LoginCommand("anna@officeflow.com", "Password123"),
            CancellationToken.None);

        await act.Should().ThrowAsync<UnauthorizedAccessException>()
            .WithMessage("Tenant account is inactive.");
    }
}
