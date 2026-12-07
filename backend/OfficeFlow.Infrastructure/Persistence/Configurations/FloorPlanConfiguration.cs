using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OfficeFlow.Domain.Entities;

namespace OfficeFlow.Infrastructure.Persistence.Configurations;

internal sealed class FloorPlanConfiguration : IEntityTypeConfiguration<FloorPlan>
{
    public void Configure(EntityTypeBuilder<FloorPlan> builder)
    {
        builder.ToTable("FloorPlans");

        builder.HasKey(plan => plan.Id);

        builder.Property(plan => plan.LocationId)
            .IsRequired();

        builder.Property(plan => plan.FloorNumber)
            .IsRequired();

        builder.HasIndex(plan => new { plan.LocationId, plan.FloorNumber })
            .IsUnique();

        builder.HasOne<Location>()
            .WithMany()
            .HasForeignKey(plan => plan.LocationId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.Property(plan => plan.RelativePath)
            .HasMaxLength(500)
            .IsRequired();

        builder.Property(plan => plan.ContentType)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(plan => plan.WidthPx)
            .IsRequired();

        builder.Property(plan => plan.HeightPx)
            .IsRequired();

        builder.Property(plan => plan.UpdatedAtUtc)
            .IsRequired();
    }
}
