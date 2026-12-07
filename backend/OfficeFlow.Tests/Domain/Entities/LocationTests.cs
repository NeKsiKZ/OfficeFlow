using FluentAssertions;
using OfficeFlow.Domain.Entities;
using OfficeFlow.Domain.Exceptions;

namespace OfficeFlow.Tests.Domain.Entities;

public sealed class LocationTests
{
    private static readonly DateTime Clock =
        new(2026, 10, 17, 12, 0, 0, DateTimeKind.Utc);

    [Fact]
    public void Create_NormalizesCodeAndTimestamps()
    {
        var location = new Location(
            " Main Campus ",
            " Kampus Główny ",
            " main ",
            " Warsaw ",
            " Primary site ",
            " Główna lokalizacja ",
            Clock);

        location.NameEn.Should().Be("Main Campus");
        location.NamePl.Should().Be("Kampus Główny");
        location.Code.Should().Be("MAIN");
        location.Address.Should().Be("Warsaw");
        location.DescriptionEn.Should().Be("Primary site");
        location.DescriptionPl.Should().Be("Główna lokalizacja");
        location.IsActive.Should().BeTrue();
        location.CreatedAtUtc.Should().Be(Clock);
    }

    [Fact]
    public void ResolveName_UsesLocale()
    {
        var location = new Location(
            "Main Campus",
            "Kampus Główny",
            "MAIN",
            createdAtUtc: Clock);

        location.ResolveName("pl").Should().Be("Kampus Główny");
        location.ResolveName("en").Should().Be("Main Campus");
    }

    [Fact]
    public void Create_RejectsEmptyEnglishName()
    {
        var act = () => new Location(" ", "Kampus", "MAIN", createdAtUtc: Clock);

        act.Should().Throw<DomainException>().WithMessage("*English name*");
    }

    [Fact]
    public void Create_RejectsEmptyPolishName()
    {
        var act = () => new Location("Campus", " ", "MAIN", createdAtUtc: Clock);

        act.Should().Throw<DomainException>().WithMessage("*Polish name*");
    }

    [Fact]
    public void Deactivate_And_Activate_ToggleFlag()
    {
        var location = new Location("Campus", "Kampus", "CAMP", createdAtUtc: Clock);

        location.Deactivate();
        location.IsActive.Should().BeFalse();

        location.Activate();
        location.IsActive.Should().BeTrue();
    }

    [Fact]
    public void SetImage_StoresNormalizedPath()
    {
        var location = new Location("Campus", "Kampus", "CAMP", createdAtUtc: Clock);

        location.SetImage(@"uploads\locations\abc.jpg");

        location.ImageRelativePath.Should().Be("uploads/locations/abc.jpg");
    }

    [Fact]
    public void ClearImage_RemovesPath()
    {
        var location = new Location("Campus", "Kampus", "CAMP", createdAtUtc: Clock);
        location.SetImage("uploads/locations/abc.jpg");

        location.ClearImage();

        location.ImageRelativePath.Should().BeNull();
    }

    [Fact]
    public void ConfigureFloors_SetsInclusiveRange()
    {
        var location = new Location("Campus", "Kampus", "CAMP", createdAtUtc: Clock);

        location.ConfigureFloors(-1, 4);

        location.MinFloorNumber.Should().Be(-1);
        location.MaxFloorNumber.Should().Be(4);
    }
}
