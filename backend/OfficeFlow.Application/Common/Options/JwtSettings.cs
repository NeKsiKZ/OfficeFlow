namespace OfficeFlow.Application.Common.Options;

public sealed class JwtSettings
{
    public const string SectionName = "Jwt";

    public string Secret { get; set; } = string.Empty;
    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public int ExpirationMinutes { get; set; } = 60;
    public string ManagerEmail { get; set; } = "admin@officeflow.com";

    /// <summary>
    /// Shared demo password for manager and tenant login (presentation accounts).
    /// </summary>
    public string DemoPassword { get; set; } = "Password123";
}
