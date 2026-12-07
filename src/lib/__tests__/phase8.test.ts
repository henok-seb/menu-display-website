import { describe, expect, it } from "vitest";
import { PATCH as updateSettings } from "@/app/api/admin/[slug]/settings/route";
import { GET as listTenants } from "@/app/api/super-admin/restaurants/route";

describe("Phase 8 settings & super-admin authorization", () => {
  it("protects restaurant settings endpoint", async () => {
    const res = await updateSettings(
      new Request("http://localhost/api/admin/kaffa-house-cafe/settings", {
        method: "PATCH",
        body: JSON.stringify({ name: "Hijack" }),
      }),
      { params: Promise.resolve({ slug: "kaffa-house-cafe" }) }
    );
    expect([401, 503]).toContain(res.status);
  });

  it("protects super-admin tenant listing endpoint", async () => {
    const res = await listTenants();
    expect([401, 503]).toContain(res.status);
  });
});
