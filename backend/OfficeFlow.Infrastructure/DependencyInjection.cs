using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using OfficeFlow.Application.Common.Interfaces;
using OfficeFlow.Application.Common.Options;
using OfficeFlow.Infrastructure.Auth;
using OfficeFlow.Infrastructure.Background;
using OfficeFlow.Infrastructure.Payments;
using OfficeFlow.Infrastructure.Persistence;
using OfficeFlow.Infrastructure.Repositories;
using OfficeFlow.Infrastructure.Storage;

namespace OfficeFlow.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "Connection string 'DefaultConnection' was not found.");

        services.Configure<JwtSettings>(configuration.GetSection(JwtSettings.SectionName));
        services.Configure<FloorPlanStorageOptions>(
            configuration.GetSection(FloorPlanStorageOptions.SectionName));

        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(connectionString));

        services.AddScoped<ILocationRepository, LocationRepository>();
        services.AddScoped<ISpaceRepository, SpaceRepository>();
        services.AddScoped<IReservationRepository, ReservationRepository>();
        services.AddScoped<ITenantRepository, TenantRepository>();
        services.AddScoped<IAdditionalServiceRepository, AdditionalServiceRepository>();
        services.AddScoped<IFloorPlanRepository, FloorPlanRepository>();
        services.AddScoped<IFloorPlanFileStorage, FloorPlanFileStorage>();
        services.AddScoped<ILocationImageFileStorage, LocationImageFileStorage>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddSingleton<IJwtTokenService, JwtTokenService>();
        services.AddSingleton<IPaymentGateway, MockPaymentGateway>();
        services.AddHostedService<ReservationCompletionService>();
        services.AddHostedService<ReservationPaymentExpiryService>();

        return services;
    }
}
