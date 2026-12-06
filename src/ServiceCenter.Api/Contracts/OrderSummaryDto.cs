namespace ServiceCenter.Api.Contracts;

// Спринт S3: зведення для керівника.
public sealed record OrderSummaryDto(
    int TotalOrders,
    IReadOnlyDictionary<string, int> ByStatus,
    decimal IssuedRevenue);
