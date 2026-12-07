import { describe, expect, it } from "vitest";
import { GET as getAdminOrders } from "@/app/api/admin/[slug]/orders/route";

describe("Phase 5 admin realtime orders & notification guard", () => {
  it("protects admin orders endpoint against unauthenticated access", async () => {
    const res = await getAdminOrders(
      new Request("http://localhost/api/admin/kaffa-house-cafe/orders"),
      { params: Promise.resolve({ slug: "kaffa-house-cafe" }) }
    );
    expect([401, 503]).toContain(res.status);
  });
});
