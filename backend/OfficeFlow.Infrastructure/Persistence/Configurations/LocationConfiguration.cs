using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Infrastructure.Persistence.Configurations;

internal sealed class LocationConfiguration : IEntityTypeConfiguration<Location>
{
    public void Configure(EntityTypeBuilder<Location> builder)
    {
        builder.ToTable("Locations");

        builder.HasKey(location => location.Id);

        builder.Property(location => location.NameEn)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(location => location.NamePl)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(location => location.Code)
            .HasMaxLength(50)
            .IsRequired();

        builder.HasIndex(location => location.Code)
            .IsUnique();

        builder.Property(location => location.Address)
            .HasMaxLength(500);

        builder.Property(location => location.DescriptionEn)
            .HasMaxLength(1000);

        builder.Property(location => location.DescriptionPl)
            .HasMaxLength(1000);

        builder.Property(location => location.ImageRelativePath)
            .HasMaxLength(500);

        builder.Property(location => location.MinFloorNumber)
            .IsRequired();

        builder.Property(location => location.MaxFloorNumber)
            .IsRequired();

        builder.Property(location => location.AutoConfirmReservations)
            .IsRequired();

        builder.Property(location => location.IsActive)
            .IsRequired();

        builder.Property(location => location.CreatedAtUtc)
            .IsRequired();
    }
}
