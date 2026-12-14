using OfficeFlow.Domain.Enums;

namespace OfficeFlow.Application.Spaces;

/// <summary>
/// Pure helpers for presentation space seeding (desk / room / parking per building).
/// </summary>
public static class PresentationSpaceSeedPlanner
{
    public const int MinSpacesPerLocation = 10;
    public const int MaxSpacesPerLocation = 50;

    public static bool ShouldSeedLocation(string code, string nameEn, bool hasExistingSpaces)
    {
        if (hasExistingSpaces)
        {
            return false;
        }

        if (code.Equals("THAI", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        if (nameEn.Contains("Novolife", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        return true;
    }

    /// <summary>
    /// Deterministic total in [10, 50] derived from the location code.
    /// </summary>
    public static int ResolveTotalCount(string locationCode)
    {
        var hash = 0;
        foreach (var character in locationCode.Trim().ToUpperInvariant())
        {
            hash = unchecked((hash * 397) ^ character);
        }

        var span = MaxSpacesPerLocation - MinSpacesPerLocation + 1;
        return MinSpacesPerLocation + Math.Abs(hash % span);
    }

    /// <summary>
    /// Splits total into desk / room / parking with at least one of each when total &gt;= 3.
    /// </summary>
    public static (int Desks, int Rooms, int Parking) SplitByType(int total)
    {
        if (total < MinSpacesPerLocation || total > MaxSpacesPerLocation)
        {
            throw new ArgumentOutOfRangeException(
                nameof(total),
                total,
                $"Total must be between {MinSpacesPerLocation} and {MaxSpacesPerLocation}.");
        }

        var desks = Math.Max(1, (int)Math.Round(total * 0.40));
        var rooms = Math.Max(1, (int)Math.Round(total * 0.30));
        var parking = total - desks - rooms;

        if (parking < 1)
        {
            if (desks >= rooms && desks > 1)
            {
                desks -= 1;
                parking += 1;
            }
            else if (rooms > 1)
            {
                rooms -= 1;
                parking += 1;
            }
        }

        while (desks + rooms + parking > total)
        {
            if (desks >= rooms && desks >= parking && desks > 1)
            {
                desks -= 1;
            }
            else if (rooms >= parking && rooms > 1)
            {
                rooms -= 1;
            }
            else if (parking > 1)
            {
                parking -= 1;
            }
            else
            {
                break;
            }
        }

        while (desks + rooms + parking < total)
        {
            desks += 1;
        }

        return (desks, rooms, parking);
    }

    public static int ResolveFloorNumber(
        SpaceType type,
        int index,
        int minFloorNumber,
        int maxFloorNumber)
    {
        var min = Math.Min(minFloorNumber, maxFloorNumber);
        var max = Math.Max(minFloorNumber, maxFloorNumber);

        if (type == SpaceType.ParkingSpace)
        {
            return min;
        }

        if (min == max)
        {
            return min;
        }

        // Prefer upper floors for desks/rooms when ground is available for parking.
        var workMin = min < max ? min + 1 : min;
        if (workMin > max)
        {
            workMin = min;
        }

        var span = max - workMin + 1;
        return workMin + (index % span);
    }
}
