import type { Order, Review } from "@/types/database";

export interface AnalyticsSummary {
  totalOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  todayOrders: number;
  todayRevenue: number;
  avgRating: number;
  totalReviews: number;
  ratingDistribution: Array<{ stars: number; count: number }>;
  dailyRevenue: Array<{ date: string; revenue: number; orders: number }>;
  peakHours: Array<{ hour: number; label: string; orders: number }>;
  bestSellers: Array<{ name: string; quantity: number; revenue: number }>;
  ordersPerTable: Array<{ tableNumber: string; orders: number; revenue: number }>;
}

export function computeRestaurantAnalytics(
  orders: Order[],
  reviews: Review[],
  now = new Date()
): AnalyticsSummary {
  const validOrders = orders.filter((o) => o.status !== "cancelled");
  const todayKey = now.toISOString().slice(0, 10);

  let totalRevenue = 0;
  let todayOrders = 0;
  let todayRevenue = 0;

  const dailyMap = new Map<string, { revenue: number; orders: number }>();
  const hourCounts = new Array<number>(24).fill(0);
  const itemMap = new Map<string, { quantity: number; revenue: number }>();
  const tableMap = new Map<string, { orders: number; revenue: number }>();

  for (const o of validOrders) {
    const amt = Number(o.total_amount) || 0;
    totalRevenue += amt;

    const dt = new Date(o.created_at);
    const dayKey = dt.toISOString().slice(0, 10);
    if (dayKey === todayKey) {
      todayOrders += 1;
      todayRevenue += amt;
    }

    const dEntry = dailyMap.get(dayKey) ?? { revenue: 0, orders: 0 };
    dEntry.revenue += amt;
    dEntry.orders += 1;
    dailyMap.set(dayKey, dEntry);

    const hr = dt.getHours();
    hourCounts[hr] = (hourCounts[hr] ?? 0) + 1;

    const tblKey = o.table?.table_number ?? "Unassigned";
    const tEntry = tableMap.get(tblKey) ?? { orders: 0, revenue: 0 };
    tEntry.orders += 1;
    tEntry.revenue += amt;
    tableMap.set(tblKey, tEntry);

    for (const item of o.items ?? []) {
      const name = item.item_name_snapshot?.en || "Item";
      const cur = itemMap.get(name) ?? { quantity: 0, revenue: 0 };
      cur.quantity += Number(item.quantity) || 0;
      cur.revenue += Number(item.line_total) || 0;
      itemMap.set(name, cur);
    }
  }

  const totalOrders = validOrders.length;
  const averageOrderValue =
    totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0;

  const totalReviews = reviews.length;
  const avgRating =
    totalReviews > 0
      ? Math.round(
          (reviews.reduce((s, r) => s + r.rating, 0) / totalReviews) * 10
        ) / 10
      : 0;

  const ratingDistribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((r) => r.rating === stars).length,
  }));

  const dailyRevenue = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, v]) => ({
      date,
      revenue: Math.round(v.revenue * 100) / 100,
      orders: v.orders,
    }));

  const peakHours = hourCounts.map((ordersCount, hour) => ({
    hour,
    label: `${String(hour).padStart(2, "0")}:00`,
    orders: ordersCount,
  }));

  const bestSellers = Array.from(itemMap.entries())
    .map(([name, v]) => ({
      name,
      quantity: v.quantity,
      revenue: Math.round(v.revenue * 100) / 100,
    }))
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 8);

  const ordersPerTable = Array.from(tableMap.entries())
    .map(([tableNumber, v]) => ({
      tableNumber,
      orders: v.orders,
      revenue: Math.round(v.revenue * 100) / 100,
    }))
    .sort((a, b) => b.orders - a.orders);

  return {
    totalOrders,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    averageOrderValue,
    todayOrders,
    todayRevenue: Math.round(todayRevenue * 100) / 100,
    avgRating,
    totalReviews,
    ratingDistribution,
    dailyRevenue,
    peakHours,
    bestSellers,
    ordersPerTable,
  };
}
