using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using OfficeFlow.Infrastructure;
using OfficeFlow.Infrastructure.Persistence;

var configuration = new ConfigurationBuilder()
    .SetBasePath(Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "OfficeFlow.Api")))
    .AddJsonFile("appsettings.json", optional: false)
    .AddJsonFile("appsettings.Development.json", optional: true)
    .Build();

var services = new ServiceCollection();
services.AddInfrastructure(configuration);

await using var provider = services.BuildServiceProvider();
using var scope = provider.CreateScope();
var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

await context.Database.MigrateAsync();
DbInitializer.EnsurePresentationAccounts(context);
DbInitializer.EnsurePresentationSpaces(context);
DbInitializer.EnsurePresentationHistoricalReservations(context);

var spaceCounts = await context.Spaces
    .GroupBy(space => space.LocationId)
    .Select(group => new { LocationId = group.Key, Count = group.Count() })
    .ToListAsync();

var reservationCounts = await (
    from reservation in context.Reservations
    join space in context.Spaces on reservation.SpaceId equals space.Id
    group reservation by space.LocationId into groupByLocation
    select new { LocationId = groupByLocation.Key, Count = groupByLocation.Count() }
).ToListAsync();

var freeFrom = new DateTime(2026, 12, 12, 0, 0, 0, DateTimeKind.Utc);
var activeOnOrAfterFreeDay = await context.Reservations.CountAsync(reservation =>
    reservation.Period.EndUtc > freeFrom
    && (reservation.Status == OfficeFlow.Domain.Enums.ReservationStatus.Pending
        || reservation.Status == OfficeFlow.Domain.Enums.ReservationStatus.Confirmed));

var locations = await context.Locations
    .OrderBy(location => location.Code)
    .Select(location => new { location.Id, location.Code, location.NameEn })
    .ToListAsync();

Console.WriteLine("CODE\tSPACES\tRESERVATIONS\tNAME");
foreach (var location in locations)
{
    var spaces = spaceCounts.FirstOrDefault(item => item.LocationId == location.Id)?.Count ?? 0;
    var reservations = reservationCounts.FirstOrDefault(item => item.LocationId == location.Id)?.Count ?? 0;
    Console.WriteLine($"{location.Code}\t{spaces}\t{reservations}\t{location.NameEn}");
}

Console.WriteLine($"Active reservations on/after 2026-12-12: {activeOnOrAfterFreeDay}");
Console.WriteLine("Presentation history seed completed.");
