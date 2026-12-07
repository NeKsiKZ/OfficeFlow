using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Enums;
using OfficeFlow.Domain.ValueObjects;

namespace OfficeFlow.Infrastructure.Persistence.Configurations;

internal sealed class SpaceConfiguration : IEntityTypeConfiguration<Space>
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public void Configure(EntityTypeBuilder<Space> builder)
    {
        builder.ToTable("Spaces");

        builder.HasKey(space => space.Id);

        builder.Property(space => space.Name)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(space => space.Code)
            .HasMaxLength(50)
            .IsRequired();

        builder.HasIndex(space => space.Code)
            .IsUnique();

        builder.Property(space => space.Description)
            .HasMaxLength(1000);

        builder.Property(space => space.IsActive)
            .IsRequired();

        builder.Property(space => space.LocationId)
            .IsRequired();

        builder.HasIndex(space => space.LocationId);

        builder.HasOne<Location>()
            .WithMany()
            .HasForeignKey(space => space.LocationId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.Property(space => space.FloorNumber)
            .IsRequired();

        builder.HasIndex(space => new { space.LocationId, space.FloorNumber });

        builder.Property(space => space.MapPolygon)
            .HasColumnType("jsonb")
            .HasConversion(
                polygon => SerializePolygon(polygon),
                json => DeserializePolygon(json),
                new ValueComparer<MapPolygon?>(
                    (left, right) => Equals(left, right),
                    polygon => polygon == null ? 0 : polygon.GetHashCode(),
                    polygon => ClonePolygon(polygon)));

        // Computed in domain; TPH discriminator stores the concrete type instead.
        builder.Ignore(space => space.Type);

        builder.HasDiscriminator<SpaceType>("SpaceType")
            .HasValue<Desk>(SpaceType.Desk)
            .HasValue<Room>(SpaceType.Room)
            .HasValue<ParkingSpace>(SpaceType.ParkingSpace);
    }

    private static string? SerializePolygon(MapPolygon? polygon)
    {
        if (polygon is null)
        {
            return null;
        }

        var payload = polygon.Points
            .Select(point => new MapPointDto(point.X, point.Y))
            .ToArray();

        return JsonSerializer.Serialize(payload, JsonOptions);
    }

    private static MapPolygon? DeserializePolygon(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return null;
        }

        var points = JsonSerializer.Deserialize<MapPointDto[]>(json, JsonOptions);
        if (points is null || points.Length == 0)
        {
            return null;
        }

        return new MapPolygon(points.Select(point => new MapPoint(point.X, point.Y)));
    }

    private static MapPolygon? ClonePolygon(MapPolygon? polygon) =>
        polygon is null
            ? null
            : new MapPolygon(polygon.Points.Select(point => new MapPoint(point.X, point.Y)));

    private sealed record MapPointDto(double X, double Y);
}
