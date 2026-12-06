using ServiceCenter.Api.Contracts;
using ServiceCenter.Api.Services;
using Xunit;

namespace ServiceCenter.Tests;

// Спринт S3: зведення для керівника.
public sealed class OrderSummaryCalculatorTests
{
    private static OrderReceiptDto Order(int id, string status, decimal totalCost) => new(
        id, $"SC-{id:D4}", status, DateTimeOffset.UtcNow,
        "Петренко Іван Васильович", "+380501234567", "Apple", "iPhone 15 Pro", $"SN-{id}",
        "Розбитий дисплей", "", "Коваленко Олександр", totalCost,
        Array.Empty<RepairItemDto>(), Array.Empty<StatusHistoryDto>());

    [Fact]
    public void Build_CountsOrdersByStatusAndSumsRevenueOfIssuedOrdersOnly()
    {
        var orders = new[]
        {
            Order(1, "Accepted", 0m),
            Order(2, "Issued", 4200m),
            Order(3, "Issued", 5500m),
        };

        var summary = OrderSummaryCalculator.Build(orders);

        Assert.Equal(3, summary.TotalOrders);
        Assert.Equal(1, summary.ByStatus["Accepted"]);
        Assert.Equal(0, summary.ByStatus["InProgress"]);
        Assert.Equal(0, summary.ByStatus["Ready"]);
        Assert.Equal(2, summary.ByStatus["Issued"]);
        Assert.Equal(9700m, summary.IssuedRevenue);
    }

    [Fact]
    public void Build_WithoutOrders_ReturnsZerosForEveryStatus()
    {
        var summary = OrderSummaryCalculator.Build(Array.Empty<OrderReceiptDto>());

        Assert.Equal(0, summary.TotalOrders);
        Assert.Equal(4, summary.ByStatus.Count);
        Assert.All(summary.ByStatus.Values, count => Assert.Equal(0, count));
        Assert.Equal(0m, summary.IssuedRevenue);
    }
}
