import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { logEvent } from "@/lib/logger";
import { POST as serviceRequestPost } from "@/app/api/service-requests/route";

describe("Phase 9 PWA, logging, and service request validation", () => {
  it("exports valid PWA manifest metadata", () => {
    const m = manifest();
    expect(m.name).toContain("BistroFlow");
    expect(m.display).toBe("standalone");
    expect(m.start_url).toBe("/");
  });

  it("formats structured JSON logs", () => {
    const line = logEvent("info", "order.created", { orderNumber: "#001" });
    const parsed = JSON.parse(line);
    expect(parsed.level).toBe("info");
    expect(parsed.event).toBe("order.created");
    expect(parsed.orderNumber).toBe("#001");
  });

  it("validates table token on Call Waiter / Request Bill service requests", async () => {
    const badRes = await serviceRequestPost(
      new Request("http://localhost/api/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_slug: "zoma-bistro",
          table_token: "invalid_token_xyz",
          type: "call_waiter",
        }),
      })
    );
    expect(badRes.status).toBe(403);

    const goodRes = await serviceRequestPost(
      new Request("http://localhost/api/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_slug: "zoma-bistro",
          table_token: "zoma_t01_1a2b3c4d5e6f708192a3b4c5",
          type: "request_bill",
        }),
      })
    );
    expect(goodRes.status).toBe(201);
  });
});
