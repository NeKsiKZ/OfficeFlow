using FluentAssertions;
using OfficeFlow.Application.Auth.Commands.Login;

namespace OfficeFlow.Tests.Application.Auth.Commands;

public sealed class LoginCommandValidatorTests
{
    private readonly LoginCommandValidator _validator = new();

    [Fact]
    public void Validate_ValidCommand_Passes()
    {
        var result = _validator.Validate(new LoginCommand("admin@officeflow.com", "Password123"));

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public void Validate_MissingPassword_Fails()
    {
        var result = _validator.Validate(new LoginCommand("admin@officeflow.com", null));

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(error => error.PropertyName == nameof(LoginCommand.Password));
    }

    [Fact]
    public void Validate_InvalidEmail_Fails()
    {
        var result = _validator.Validate(new LoginCommand("not-an-email", "Password123"));

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(error => error.PropertyName == nameof(LoginCommand.Email));
    }
}
