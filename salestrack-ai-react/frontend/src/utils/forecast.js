/**
 * Compute 7-day moving average daily sales and estimated days of stock remaining for each product.
 */
export function computeStockForecasts(products, orders) {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const unitsSoldLast7Days = {};
  orders
    .filter((o) => o.status !== 'Cancelled' && new Date(o.createdAt) >= sevenDaysAgo)
    .forEach((o) => {
      (o.items || []).forEach((item) => {
        unitsSoldLast7Days[item.productId] = (unitsSoldLast7Days[item.productId] || 0) + item.qty;
      });
    });

  const forecasts = {};
  products.forEach((p) => {
    const sold7 = unitsSoldLast7Days[p.id] || 0;
    const avgDaily = sold7 > 0 ? sold7 / 7 : 0.25;
    const daysLeft = p.stock <= 0 ? 0 : Math.max(1, Math.round(p.stock / avgDaily));
    forecasts[p.id] = {
      soldLast7Days: sold7,
      avgDaily: Number(avgDaily.toFixed(2)),
      daysLeft,
    };
  });

  return forecasts;
}

/**
 * Compute 7-day moving average revenue for the dashboard/reports.
 */
export function compute7DayMovingAvgRevenue(orders) {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentTotal = orders
    .filter((o) => o.status !== 'Cancelled' && new Date(o.createdAt) >= sevenDaysAgo)
    .reduce((sum, o) => sum + Number(o.total || 0), 0);
  return Math.round(recentTotal / 7);
}
