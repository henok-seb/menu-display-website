import { describe, expect, it, beforeEach } from "vitest";
import { computeServerOrderTotals } from "@/lib/orders/pricing";
import { checkRateLimit, resetRateLimitForTest } from "@/lib/orders/rate-limit";
import { DEMO_VENUES } from "@/lib/data/demo-seed";
import { POST as submitOrderPost } from "@/app/api/orders/route";

describe("Phase 4 server pricing, rate-limit, and idempotent order flow", () => {
  beforeEach(() => {
    resetRateLimitForTest();
  });

  it("computes server totals including modifier deltas, tax, and service charge", () => {
    const kaffa = DEMO_VENUES["kaffa-house-cafe"];
    const chechebsa = kaffa.items[0]; // price 340, extra egg +90
    const result = computeServerOrderTotals(
      kaffa.items,
      [
        {
          item_id: chechebsa.id,
          quantity: 2,
          selected_option_ids: [{ group_id: "g1", option_id: "o1" }],
          notes: "light spice",
        },
      ],
      0.15,
      0.05
    );

    expect(result.lines[0].unit_price).toBe(430);
    expect(result.subtotal).toBe(860);
    expect(result.tax_amount).toBe(129);
    expect(result.service_charge_amount).toBe(43);
    expect(result.total_amount).toBe(1032);
  });

  it("rejects sold-out items and missing required modifiers", () => {
    const kaffa = DEMO_VENUES["kaffa-house-cafe"];
    const soldOutItems = kaffa.items.map((i, idx) =>
      idx === 0 ? { ...i, is_sold_out: true } : i
    );
    expect(() =>
      computeServerOrderTotals(
        soldOutItems,
        [{ item_id: soldOutItems[0].id, quantity: 1, selected_option_ids: [] }],
        0.15,
        0.05
      )
    ).toThrow(/sold out/i);

    // Yirgacheffe coffee has a required Size modifier
    const coffee = kaffa.items.find((i) => i.id === "a2000000-0000-0000-0000-000000000005")!;
    expect(() =>
      computeServerOrderTotals(
        kaffa.items,
        [{ item_id: coffee.id, quantity: 1, selected_option_ids: [] }],
        0.15,
        0.05
      )
    ).toThrow(/select an option/i);
  });

  it("enforces sliding-window rate limits", () => {
    const k = "table-1";
    expect(checkRateLimit(k, { maxRequests: 2, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkRateLimit(k, { maxRequests: 2, windowMs: 60_000 }).allowed).toBe(true);
    const third = checkRateLimit(k, { maxRequests: 2, windowMs: 60_000 });
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("validates table QR token and enforces order idempotency in POST /api/orders", async () => {
    const badReq = new Request("http://localhost/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurant_slug: "kaffa-house-cafe",
        table_token: "spoofed_token_1234",
        idempotency_key: "idem-key-11111111",
        items: [
          {
            item_id: "a2000000-0000-0000-0000-000000000003",
            quantity: 1,
            selected_option_ids: [],
          },
        ],
      }),
    });
    const badRes = await submitOrderPost(badReq);
    expect(badRes.status).toBe(403);

    const payload = {
      restaurant_slug: "kaffa-house-cafe",
      table_token: "kaffa_t01_9f8e7d6c5b4a3210fedcba98",
      idempotency_key: "idem-key-22222222",
      items: [
        {
          item_id: "a2000000-0000-0000-0000-000000000003",
          quantity: 2,
          selected_option_ids: [],
        },
      ],
    };

    const res1 = await submitOrderPost(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    );
    expect(res1.status).toBe(201);
    const data1 = await res1.json();
    expect(data1.order.subtotal).toBe(480);

    const res2 = await submitOrderPost(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    );
    expect(res2.status).toBe(200);
    const data2 = await res2.json();
    expect(data2.idempotentReplay).toBe(true);
    expect(data2.order.id).toBe(data1.order.id);
  });
});
