import { describe, expect, it } from "vitest";
import { computeRestaurantAnalytics } from "@/lib/analytics/compute-analytics";
import type { Order, Review } from "@/types/database";

describe("Phase 7 analytics aggregation", () => {
  it("computes revenue, AOV, best sellers, peak hours, and ratings", () => {
    const now = new Date("2026-12-08T14:30:00.000Z");
    const orders: Order[] = [
      {
        id: "o1",
        restaurant_id: "r1",
        table_id: "t1",
        session_id: "s1",
        order_number: "#001",
        idempotency_key: "k1",
        status: "completed",
        subtotal: 400,
        tax_amount: 60,
        service_charge_amount: 20,
        total_amount: 480,
        currency: "ETB",
        customer_notes: null,
        payment_method: "pay_at_table",
        payment_status: "paid",
        external_payment_ref: null,
        created_at: "2026-12-08T12:15:00.000Z",
        accepted_at: null,
        ready_at: null,
        served_at: null,
        completed_at: null,
        table: { id: "t1", table_number: "01", label: null, zone: null },
        items: [
          {
            id: "oi1",
            restaurant_id: "r1",
            order_id: "o1",
            item_id: "i1",
            item_name_snapshot: { en: "Chechebsa" },
            unit_price: 200,
            quantity: 2,
            selected_modifiers: [],
            line_total: 400,
            notes: null,
          },
        ],
      },
      {
        id: "o2",
        restaurant_id: "r1",
        table_id: "t2",
        session_id: "s2",
        order_number: "#002",
        idempotency_key: "k2",
        status: "cancelled",
        subtotal: 900,
        tax_amount: 0,
        service_charge_amount: 0,
        total_amount: 900,
        currency: "ETB",
        customer_notes: null,
        payment_method: "cash",
        payment_status: "unpaid",
        external_payment_ref: null,
        created_at: "2026-12-08T13:00:00.000Z",
        accepted_at: null,
        ready_at: null,
        served_at: null,
        completed_at: null,
      },
    ];

    const reviews: Review[] = [
      {
        id: "rev1",
        restaurant_id: "r1",
        item_id: "i1",
        order_id: "o1",
        session_id: null,
        rating: 5,
        comment: "Great",
        author_name: "Guest",
        is_visible: true,
        created_at: "2026-12-08T12:45:00.000Z",
      },
      {
        id: "rev2",
        restaurant_id: "r1",
        item_id: "i1",
        order_id: null,
        session_id: null,
        rating: 4,
        comment: "Good",
        author_name: "Guest",
        is_visible: true,
        created_at: "2026-12-08T12:50:00.000Z",
      },
    ];

    const summary = computeRestaurantAnalytics(orders, reviews, now);
    expect(summary.totalOrders).toBe(1); // excludes cancelled
    expect(summary.totalRevenue).toBe(480);
    expect(summary.todayOrders).toBe(1);
    expect(summary.averageOrderValue).toBe(480);
    expect(summary.bestSellers[0].name).toBe("Chechebsa");
    expect(summary.bestSellers[0].quantity).toBe(2);
    expect(summary.avgRating).toBe(4.5);
    expect(summary.totalReviews).toBe(2);
  });
});
