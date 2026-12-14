using OfficeFlow.Application.Reservations;
using OfficeFlow.Application.Spaces;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Enums;
using OfficeFlow.Domain.Exceptions;
using OfficeFlow.Domain.ValueObjects;

namespace OfficeFlow.Infrastructure.Persistence;

public static class DbInitializer
{
    /// <summary>
    /// Stable id used for the seeded main campus so migrations/backfills stay deterministic.
    /// </summary>
    public static readonly Guid DefaultLocationId =
        Guid.Parse("a1111111-1111-1111-1111-111111111111");

    /// <summary>
    /// Presentation accounts (shared password from Jwt:DemoPassword, default Password123):
    /// Manager: admin@officeflow.com
    /// Tenant:  jan@officeflow.com
    /// Tenant:  anna@officeflow.com
    /// </summary>
    public static void Initialize(ApplicationDbContext context)
    {
        EnsureDefaultLocation(context);
        SeedTenantsAndSpaces(context);
        SeedAdditionalServices(context);
        SeedHistoricalReservations(context);
    }

    /// <summary>
    /// Ensures the two presentation tenant accounts exist without seeding spaces/reservations.
    /// Manager login is config-based (<c>Jwt:ManagerEmail</c>) and does not need a DB row.
    /// </summary>
    public static void EnsurePresentationAccounts(ApplicationDbContext context)
    {
        EnsureTenantIfMissing(
            context,
            firstName: "Jan",
            lastName: "Kowalski",
            email: "jan@officeflow.com",
            phoneNumber: "+48 500 100 200",
            companyName: "Kowalski Consulting");

        EnsureTenantIfMissing(
            context,
            firstName: "Anna",
            lastName: "Nowak",
            email: "anna@officeflow.com",
            phoneNumber: "+48 501 200 300",
            companyName: "Nowak Design Studio");
    }

    /// <summary>
    /// Seeds desk / room / parking inventories (10–50 spaces) for every location
    /// except Novolife Headquarters. Skips buildings that already have spaces.
    /// </summary>
    public static void EnsurePresentationSpaces(ApplicationDbContext context)
    {
        var locations = context.Locations.OrderBy(location => location.Code).ToList();
        if (locations.Count == 0)
        {
            return;
        }

        var occupiedLocationIds = context.Spaces
            .Select(space => space.LocationId)
            .Distinct()
            .ToHashSet();

        var added = false;

        foreach (var location in locations)
        {
            var hasSpaces = occupiedLocationIds.Contains(location.Id);
            if (!PresentationSpaceSeedPlanner.ShouldSeedLocation(
                    location.Code,
                    location.NameEn,
                    hasSpaces))
            {
                continue;
            }

            var spaces = CreatePresentationSpacesForLocation(location);
            context.Spaces.AddRange(spaces);
            added = true;
        }

        if (added)
        {
            context.SaveChanges();
        }
    }

    /// <summary>
    /// Seeds 60–150 completed past reservations per location (mid-2025 → 11 Dec 2026).
    /// Ensures no seeded booking is active on/after 12 Dec 2026.
    /// </summary>
    public static void EnsurePresentationHistoricalReservations(ApplicationDbContext context)
    {
        var tenants = context.Tenants.Where(tenant => tenant.IsActive).OrderBy(tenant => tenant.Email).ToList();
        if (tenants.Count == 0)
        {
            return;
        }

        var locations = context.Locations.OrderBy(location => location.Code).ToList();
        if (locations.Count == 0)
        {
            return;
        }

        var allSpaces = context.Spaces.Where(space => space.IsActive).ToList();
        var spacesByLocation = allSpaces
            .GroupBy(space => space.LocationId)
            .ToDictionary(group => group.Key, group => group.ToList());

        var spaceLocationById = allSpaces.ToDictionary(space => space.Id, space => space.LocationId);
        var reservationCounts = context.Reservations
            .Select(reservation => reservation.SpaceId)
            .AsEnumerable()
            .Where(spaceId => spaceLocationById.ContainsKey(spaceId))
            .GroupBy(spaceId => spaceLocationById[spaceId])
            .ToDictionary(group => group.Key, group => group.Count());

        var roomMonthStarts = PresentationReservationSeedPlanner.EligibleRoomMonthStarts();
        var added = false;

        foreach (var location in locations)
        {
            if (!spacesByLocation.TryGetValue(location.Id, out var spaces) || spaces.Count == 0)
            {
                continue;
            }

            var existingCount = reservationCounts.GetValueOrDefault(location.Id);
            var target = PresentationReservationSeedPlanner.ResolveReservationCount(location.Code);
            if (existingCount >= PresentationReservationSeedPlanner.MinReservationsPerLocation)
            {
                continue;
            }

            var toCreate = target - existingCount;
            var created = CreateHistoricalReservationsForLocation(
                tenants,
                spaces,
                roomMonthStarts,
                location.Code,
                toCreate);

            if (created.Count == 0)
            {
                continue;
            }

            context.Reservations.AddRange(created);
            added = true;
        }

        if (added)
        {
            context.SaveChanges();
        }

        ClearOccupancyFromFreeDay(context);
    }

    /// <summary>
    /// Cancels any pending/confirmed bookings that would still occupy spaces on/after 12 Dec 2026.
    /// Completes confirmed bookings whose period already ended by that day.
    /// </summary>
    private static void ClearOccupancyFromFreeDay(ApplicationDbContext context)
    {
        var freeFrom = PresentationReservationSeedPlanner.OccupancyFreeFromUtc;
        var changed = false;

        foreach (var reservation in context.Reservations.ToList())
        {
            if (reservation.Status is ReservationStatus.Pending or ReservationStatus.Confirmed
                && reservation.Period.EndUtc > freeFrom)
            {
                reservation.Cancel();
                changed = true;
                continue;
            }

            if (reservation.TryCompleteIfDue(freeFrom))
            {
                changed = true;
            }
        }

        if (changed)
        {
            context.SaveChanges();
        }
    }

    private static List<Reservation> CreateHistoricalReservationsForLocation(
        IReadOnlyList<Tenant> tenants,
        IReadOnlyList<Space> spaces,
        IReadOnlyList<DateTime> roomMonthStarts,
        string locationCode,
        int toCreate)
    {
        var desks = spaces.OfType<Desk>().OrderBy(space => space.Code).ToList();
        var rooms = spaces.OfType<Room>().OrderBy(space => space.Code).ToList();
        var parking = spaces.OfType<ParkingSpace>().OrderBy(space => space.Code).ToList();

        if (desks.Count == 0 && rooms.Count == 0 && parking.Count == 0)
        {
            return [];
        }

        var rng = new Random(PresentationReservationSeedPlanner.StableSeed(locationCode));
        var reservations = new List<Reservation>(toCreate);
        var attempts = 0;
        var maxAttempts = toCreate * 8;

        while (reservations.Count < toCreate && attempts < maxAttempts)
        {
            attempts++;
            var roll = rng.Next(100);
            try
            {
                Reservation? reservation = null;

                if (roll < 50 && desks.Count > 0)
                {
                    reservation = CreateSeededHourlyReservation(
                        tenants[rng.Next(tenants.Count)],
                        desks[rng.Next(desks.Count)],
                        rng);
                }
                else if (roll < 80 && parking.Count > 0)
                {
                    reservation = CreateSeededHourlyReservation(
                        tenants[rng.Next(tenants.Count)],
                        parking[rng.Next(parking.Count)],
                        rng);
                }
                else if (rooms.Count > 0 && roomMonthStarts.Count > 0)
                {
                    reservation = CreateSeededRoomReservation(
                        tenants[rng.Next(tenants.Count)],
                        rooms[rng.Next(rooms.Count)],
                        roomMonthStarts[rng.Next(roomMonthStarts.Count)],
                        rng);
                }
                else if (desks.Count > 0)
                {
                    reservation = CreateSeededHourlyReservation(
                        tenants[rng.Next(tenants.Count)],
                        desks[rng.Next(desks.Count)],
                        rng);
                }

                if (reservation is null)
                {
                    continue;
                }

                if (!PresentationReservationSeedPlanner.PeriodEndsBeforeOccupancyFree(
                        reservation.Period.EndUtc))
                {
                    continue;
                }

                FinalizeSeededReservation(reservation, rng);
                reservations.Add(reservation);
            }
            catch (DomainException)
            {
                // Skip invalid random draws.
            }
            catch (ArgumentException)
            {
                // Skip invalid periods.
            }
        }

        return reservations;
    }

    private static Reservation CreateSeededHourlyReservation(
        Tenant tenant,
        Space space,
        Random rng)
    {
        var dayOffset = rng.Next(PresentationReservationSeedPlanner.TotalHistoryDays());
        var day = PresentationReservationSeedPlanner.HistoryFromUtc.Date.AddDays(dayOffset);
        var startHour = 8 + rng.Next(0, 9);
        var durationHours = 1 + rng.Next(0, 8);
        var start = DateTime.SpecifyKind(day.AddHours(startHour), DateTimeKind.Utc);
        var end = start.AddHours(durationHours);

        if (end > PresentationReservationSeedPlanner.OccupancyFreeFromUtc)
        {
            end = PresentationReservationSeedPlanner.OccupancyFreeFromUtc;
            if (end - start < TimeSpan.FromHours(1))
            {
                start = end.AddHours(-2);
            }
        }

        var createClock = start.AddHours(-(2 + rng.Next(0, 10)));
        return new Reservation(tenant, space, new DateRange(start, end), clockUtc: createClock);
    }

    private static Reservation CreateSeededRoomReservation(
        Tenant tenant,
        Room room,
        DateTime monthStartUtc,
        Random rng)
    {
        var createClock = monthStartUtc.AddDays(-(3 + rng.Next(0, 10)));
        var period = DateRange.ForCalendarMonths(monthStartUtc, 1);
        return new Reservation(tenant, room, period, clockUtc: createClock);
    }

    private static void FinalizeSeededReservation(Reservation reservation, Random rng)
    {
        // Stay inside the shortest payment window (desk/parking: 15 minutes).
        var payClock = reservation.CreatedAtUtc.AddMinutes(1 + rng.Next(0, 12));
        TrySeedPayAndConfirm(reservation, payClock);

        // Most become completed; a minority stay cancelled after confirm for ledger variety.
        if (rng.Next(100) < 10 && reservation.Status == ReservationStatus.Confirmed)
        {
            reservation.Cancel();
            return;
        }

        reservation.TryCompleteIfDue(PresentationReservationSeedPlanner.OccupancyFreeFromUtc);
    }

    private static List<Space> CreatePresentationSpacesForLocation(Location location)
    {
        var total = PresentationSpaceSeedPlanner.ResolveTotalCount(location.Code);
        var (deskCount, roomCount, parkingCount) = PresentationSpaceSeedPlanner.SplitByType(total);
        var prefix = location.Code.Trim().ToUpperInvariant();
        var spaces = new List<Space>(total);

        for (var index = 1; index <= deskCount; index++)
        {
            var floorNumber = PresentationSpaceSeedPlanner.ResolveFloorNumber(
                SpaceType.Desk,
                index - 1,
                location.MinFloorNumber,
                location.MaxFloorNumber);
            var rate = 22m + ((index - 1) % 5) * 2m;

            spaces.Add(new Desk(
                name: $"Desk {index}",
                code: $"{prefix}-DSK-{index:00}",
                hourlyRate: new Money(rate),
                locationId: location.Id,
                floor: floorNumber.ToString(),
                zone: "Open Office",
                description: $"Hot desk {index} at {location.NameEn}.",
                floorNumber: floorNumber));
        }

        for (var index = 1; index <= roomCount; index++)
        {
            var floorNumber = PresentationSpaceSeedPlanner.ResolveFloorNumber(
                SpaceType.Room,
                index - 1,
                location.MinFloorNumber,
                location.MaxFloorNumber);
            var rate = 1800m + ((index - 1) % 6) * 250m;
            var area = 12m + ((index - 1) % 5) * 4m;
            var capacity = 2 + ((index - 1) % 4);

            spaces.Add(new Room(
                name: $"Room {index}",
                code: $"{prefix}-RM-{index:00}",
                monthlySubscriptionRate: new Money(rate),
                areaSquareMeters: area,
                capacity: capacity,
                locationId: location.Id,
                description: $"Private room {index} at {location.NameEn}.",
                floorNumber: floorNumber));
        }

        for (var index = 1; index <= parkingCount; index++)
        {
            var floorNumber = PresentationSpaceSeedPlanner.ResolveFloorNumber(
                SpaceType.ParkingSpace,
                index - 1,
                location.MinFloorNumber,
                location.MaxFloorNumber);
            var rate = 6m + ((index - 1) % 4);
            var spot = $"{prefix}-P{index:00}";

            spaces.Add(new ParkingSpace(
                name: $"Parking {index}",
                code: $"{prefix}-PRK-{index:00}",
                spotNumber: spot,
                hourlyRate: new Money(rate),
                locationId: location.Id,
                level: floorNumber == location.MinFloorNumber ? "Outdoor" : floorNumber.ToString(),
                description: $"Parking spot {index} at {location.NameEn}.",
                floorNumber: floorNumber));
        }

        return spaces;
    }

    private static void EnsureTenantIfMissing(
        ApplicationDbContext context,
        string firstName,
        string lastName,
        string email,
        string? phoneNumber,
        string? companyName)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();
        if (context.Tenants.Any(tenant => tenant.Email == normalizedEmail))
        {
            return;
        }

        context.Tenants.Add(new Tenant(firstName, lastName, normalizedEmail, phoneNumber, companyName));
        context.SaveChanges();
    }

    private static Location EnsureDefaultLocation(ApplicationDbContext context)
    {
        var existing = context.Locations.FirstOrDefault(location => location.Id == DefaultLocationId)
            ?? context.Locations.FirstOrDefault(location => location.Code == "MAIN");

        if (existing is not null)
        {
            return existing;
        }

        var location = new Location(
            DefaultLocationId,
            nameEn: "Main Campus",
            namePl: "Kampus Główny",
            code: "MAIN",
            address: "Warsaw Business Park",
            descriptionEn: "Primary OfficeFlow campus with indoor floors and outdoor parking.",
            descriptionPl: "Główny kampus OfficeFlow z piętrami wewnętrznymi i parkingiem zewnętrznym.",
            createdAtUtc: new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc),
            minFloorNumber: 0,
            maxFloorNumber: 2,
            autoConfirmReservations: false);

        context.Locations.Add(location);
        context.SaveChanges();
        return location;
    }

    private static void SeedTenantsAndSpaces(ApplicationDbContext context)
    {
        var locationId = EnsureDefaultLocation(context).Id;

        if (!context.Spaces.Any() && !context.Tenants.Any())
        {
            var tenants = new[]
            {
                new Tenant(
                    firstName: "Jan",
                    lastName: "Kowalski",
                    email: "jan@officeflow.com",
                    phoneNumber: "+48 500 100 200",
                    companyName: "Kowalski Consulting"),
                new Tenant(
                    firstName: "Anna",
                    lastName: "Nowak",
                    email: "anna@officeflow.com",
                    phoneNumber: "+48 501 200 300",
                    companyName: "Nowak Design Studio")
            };

            // Main campus: Building A = rooms, Building B = desks, outside = parking.
            var desks = new[]
            {
                new Desk("Biurko A1", "DESK-A1", new Money(25m), locationId, floor: "1", zone: "Open Office", floorNumber: 1),
                new Desk("Biurko A2", "DESK-A2", new Money(25m), locationId, floor: "1", zone: "Open Office", floorNumber: 1),
                new Desk("Biurko A3", "DESK-A3", new Money(25m), locationId, floor: "1", zone: "Open Office", floorNumber: 1),
                new Desk("Biurko B1", "DESK-B1", new Money(28m), locationId, floor: "1", zone: "Open Office", floorNumber: 1),
                new Desk("Biurko B2", "DESK-B2", new Money(28m), locationId, floor: "1", zone: "Open Office", floorNumber: 1)
            };

            var rooms = new[]
            {
                new Room(
                    "Gabinet Premium",
                    "ROOM-PREMIUM",
                    new Money(3500m),
                    areaSquareMeters: 28m,
                    capacity: 4,
                    locationId: locationId,
                    description: "Private cabinet in the cabinets building.",
                    floorNumber: 1),
                new Room(
                    "Gabinet Standard",
                    "ROOM-STD",
                    new Money(2200m),
                    areaSquareMeters: 16m,
                    capacity: 2,
                    locationId: locationId,
                    description: "Compact private office in the cabinets building.",
                    floorNumber: 1)
            };

            context.Tenants.AddRange(tenants);
            context.Spaces.AddRange(desks);
            context.Spaces.AddRange(rooms);
            context.Spaces.AddRange(CreateOutdoorParkingSpots(locationId));
            context.SaveChanges();
            return;
        }

        EnsureOutdoorParkingSpots(context, locationId);
    }

    private static ParkingSpace[] CreateOutdoorParkingSpots(Guid locationId) =>
    [
        new ParkingSpace(
            "Parking P1",
            "PARK-P1",
            "P1",
            new Money(8m),
            locationId,
            level: "Outdoor",
            description: "Outdoor parking spot next to the campus entrance.",
            floorNumber: 0),
        new ParkingSpace(
            "Parking P2",
            "PARK-P2",
            "P2",
            new Money(8m),
            locationId,
            level: "Outdoor",
            description: "Outdoor parking spot next to the campus entrance.",
            floorNumber: 0),
        new ParkingSpace(
            "Parking P3",
            "PARK-P3",
            "P3",
            new Money(8m),
            locationId,
            level: "Outdoor",
            description: "Outdoor parking spot next to the campus entrance.",
            floorNumber: 0),
        new ParkingSpace(
            "Parking P4",
            "PARK-P4",
            "P4",
            new Money(8m),
            locationId,
            level: "Outdoor",
            description: "Outdoor parking spot next to the campus entrance.",
            floorNumber: 0)
    ];

    private static void EnsureOutdoorParkingSpots(ApplicationDbContext context, Guid locationId)
    {
        var existingCodes = context.Spaces
            .OfType<ParkingSpace>()
            .Select(space => space.Code)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var missing = CreateOutdoorParkingSpots(locationId)
            .Where(spot => !existingCodes.Contains(spot.Code))
            .ToArray();

        if (missing.Length == 0)
        {
            return;
        }

        context.Spaces.AddRange(missing);
        context.SaveChanges();
    }

    private static void SeedAdditionalServices(ApplicationDbContext context)
    {
        if (!context.AdditionalServices.Any())
        {
            context.AdditionalServices.AddRange(
                new AdditionalService(
                    nameEn: "Underground parking",
                    namePl: "Parking podziemny",
                    price: new Money(50m),
                    applicableSpaceTypes: [SpaceType.Desk, SpaceType.Room],
                    descriptionEn: "Indoor parking bay. Monthly rate when attached to rooms.",
                    descriptionPl: "Miejsce parkingowe w hali. Przy gabinetach — stawka miesięczna."),
                new AdditionalService(
                    nameEn: "Locker",
                    namePl: "Szafka",
                    price: new Money(20m),
                    applicableSpaceTypes: [SpaceType.Desk, SpaceType.Room],
                    descriptionEn: "Personal locker. Monthly rate when attached to rooms.",
                    descriptionPl: "Indywidualna szafka. Przy gabinetach — stawka miesięczna."),
                new AdditionalService(
                    nameEn: "Media pack",
                    namePl: "Pakiet mediów",
                    price: new Money(35m),
                    applicableSpaceTypes: [SpaceType.Desk, SpaceType.Room],
                    descriptionEn: "Printer, scanner, and premium Wi‑Fi. Monthly rate for rooms.",
                    descriptionPl: "Drukarka, skaner i Wi‑Fi premium. Przy gabinetach — stawka miesięczna."),
                new AdditionalService(
                    nameEn: "Car wash",
                    namePl: "Mycie pojazdu",
                    price: new Money(40m),
                    applicableSpaceTypes: [SpaceType.ParkingSpace],
                    descriptionEn: "One-time car wash with a parking reservation.",
                    descriptionPl: "Jednorazowe mycie pojazdu przy rezerwacji parkingu."));

            context.SaveChanges();
            return;
        }

        if (!context.AdditionalServices.Any(service => service.NamePl == "Mycie pojazdu"
            || service.NameEn == "Car wash"))
        {
            context.AdditionalServices.Add(
                new AdditionalService(
                    nameEn: "Car wash",
                    namePl: "Mycie pojazdu",
                    price: new Money(40m),
                    applicableSpaceTypes: [SpaceType.ParkingSpace],
                    descriptionEn: "One-time car wash with a parking reservation.",
                    descriptionPl: "Jednorazowe mycie pojazdu przy rezerwacji parkingu."));
            context.SaveChanges();
        }
    }

    /// <summary>
    /// Seeds ~60 days of past desk/parking bookings plus a couple of room months
    /// so the manager dashboard chart has realistic history.
    /// </summary>
    private static void SeedHistoricalReservations(ApplicationDbContext context)
    {
        if (context.Reservations.Any())
        {
            return;
        }

        var tenants = context.Tenants.OrderBy(tenant => tenant.Email).ToList();
        var desks = context.Spaces.OfType<Desk>().OrderBy(space => space.Code).ToList();
        var parking = context.Spaces.OfType<ParkingSpace>().OrderBy(space => space.Code).ToList();
        var rooms = context.Spaces.OfType<Room>().OrderBy(space => space.Code).ToList();

        if (tenants.Count == 0 || desks.Count == 0)
        {
            return;
        }

        var now = DateTime.UtcNow;
        var today = DateTime.SpecifyKind(now.Date, DateTimeKind.Utc);
        var reservations = new List<Reservation>();

        for (var dayOffset = 60; dayOffset >= 1; dayOffset--)
        {
            var day = today.AddDays(-dayOffset);
            var tenant = tenants[dayOffset % tenants.Count];
            var desk = desks[dayOffset % desks.Count];

            // Skip some days to keep the series uneven (weekends lighter).
            if (day.DayOfWeek is DayOfWeek.Saturday && dayOffset % 3 != 0)
            {
                continue;
            }

            var start = day.AddHours(8 + (dayOffset % 4));
            var end = start.AddHours(2 + (dayOffset % 3));
            var createClock = start.AddHours(-6);

            var reservation = new Reservation(
                tenant,
                desk,
                new DateRange(start, end),
                clockUtc: createClock);

            TrySeedPayAndConfirm(reservation, createClock.AddMinutes(1));

            if (end <= now)
            {
                reservation.TryCompleteIfDue(now);
            }

            // Every ~10th booking cancelled after confirm for cancelled revenue.
            if (dayOffset % 10 == 0 && reservation.Status == ReservationStatus.Confirmed)
            {
                reservation.Cancel();
            }

            reservations.Add(reservation);

            if (parking.Count > 0 && dayOffset % 2 == 0)
            {
                var spot = parking[dayOffset % parking.Count];
                var parkStart = day.AddHours(10);
                var parkEnd = parkStart.AddHours(3);
                var parkClock = parkStart.AddHours(-4);
                var parkReservation = new Reservation(
                    tenants[(dayOffset + 1) % tenants.Count],
                    spot,
                    new DateRange(parkStart, parkEnd),
                    clockUtc: parkClock);
                TrySeedPayAndConfirm(parkReservation, parkClock.AddMinutes(1));
                if (parkEnd <= now)
                {
                    parkReservation.TryCompleteIfDue(now);
                }

                reservations.Add(parkReservation);
            }
        }

        // Two completed room months in the recent past (calendar months).
        if (rooms.Count > 0)
        {
            for (var monthOffset = 2; monthOffset >= 1; monthOffset--)
            {
                var monthStart = new DateTime(
                    today.Year,
                    today.Month,
                    1,
                    0,
                    0,
                    0,
                    DateTimeKind.Utc).AddMonths(-monthOffset);
                var createClock = monthStart.AddDays(-5);
                var room = rooms[monthOffset % rooms.Count];
                var roomReservation = new Reservation(
                    tenants[monthOffset % tenants.Count],
                    room,
                    DateRange.ForCalendarMonths(monthStart, 1),
                    clockUtc: createClock);
                TrySeedPayAndConfirm(roomReservation, createClock.AddHours(1));
                roomReservation.TryCompleteIfDue(now);
                reservations.Add(roomReservation);
            }
        }

        // A couple of upcoming pending bookings for the confirmation queue.
        if (desks.Count > 0)
        {
            var pendingStart = today.AddDays(2).AddHours(9);
            var pending = new Reservation(
                tenants[0],
                desks[0],
                new DateRange(pendingStart, pendingStart.AddHours(2)),
                clockUtc: now);
            reservations.Add(pending);

            if (desks.Count > 1)
            {
                var pending2Start = today.AddDays(3).AddHours(11);
                reservations.Add(
                    new Reservation(
                        tenants[tenants.Count - 1],
                        desks[1],
                        new DateRange(pending2Start, pending2Start.AddHours(3)),
                        clockUtc: now));
            }
        }

        context.Reservations.AddRange(reservations);
        context.SaveChanges();
    }

    private static void TrySeedPayAndConfirm(Reservation reservation, DateTime payClockUtc)
    {
        try
        {
            reservation.MarkPaid(payClockUtc);
        }
        catch (DomainException)
        {
            // Seed continues even if payment window edge-cases fail.
        }

        if (reservation.Status == ReservationStatus.Pending)
        {
            reservation.Confirm();
        }
    }
}

