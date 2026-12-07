using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Enums;

namespace OfficeFlow.Infrastructure.Persistence.Configurations;

internal sealed class AdditionalServiceConfiguration : IEntityTypeConfiguration<AdditionalService>
{
    public void Configure(EntityTypeBuilder<AdditionalService> builder)
    {
        builder.ToTable("AdditionalServices");

        builder.HasKey(service => service.Id);

        builder.Property(service => service.NameEn)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(service => service.NamePl)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(service => service.DescriptionEn)
            .HasMaxLength(1000);

        builder.Property(service => service.DescriptionPl)
            .HasMaxLength(1000);

        builder.OwnsOne(service => service.Price, money =>
        {
            money.Property(m => m.Amount)
                .HasColumnName("PriceAmount")
                .HasPrecision(18, 2)
                .IsRequired();

            money.Property(m => m.Currency)
                .HasColumnName("PriceCurrency")
                .HasMaxLength(3)
                .IsRequired();
        });

        builder.Navigation(service => service.Price).IsRequired();

        builder.PrimitiveCollection(service => service.ApplicableSpaceTypes)
            .ElementType()
            .HasConversion<int>();

        builder.Navigation(service => service.Reservations)
            .UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.HasIndex(service => service.NameEn);
    }
}
