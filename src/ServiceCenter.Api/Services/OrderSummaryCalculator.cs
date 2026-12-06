using ServiceCenter.Api.Contracts;
using ServiceCenter.Api.Models;

namespace ServiceCenter.Api.Services;

// Спринт S3: кількість замовлень за кожним статусом і виручка за виданими замовленнями.
public static class OrderSummaryCalculator
{
    public static OrderSummaryDto Build(IEnumerable<OrderReceiptDto> orders)
    {
        var list = orders.ToList();

        var byStatus = Enum.GetNames<OrderStatus>()
            .ToDictionary(name => name, name => list.Count(o => o.Status == name));

        var issuedRevenue = list
            .Where(o => o.Status == nameof(OrderStatus.Issued))
            .Sum(o => o.TotalCost);

        return new OrderSummaryDto(list.Count, byStatus, issuedRevenue);
    }
}
