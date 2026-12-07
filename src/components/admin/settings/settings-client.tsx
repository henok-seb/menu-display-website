"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Save, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import type {
  OpeningHourDay,
  Restaurant,
  RestaurantMember,
  StaffRole,
} from "@/types/database";

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export function SettingsClient({
  restaurant,
  initialMembers,
  currentUserRole,
}: {
  restaurant: Restaurant;
  initialMembers: RestaurantMember[];
  currentUserRole: StaffRole | "super_admin";
}) {
  const router = useRouter();

  const [name, setName] = React.useState(restaurant.name);
  const [descEn, setDescEn] = React.useState(restaurant.description_i18n.en ?? "");
  const [descAm, setDescAm] = React.useState(restaurant.description_i18n.am ?? "");
  const [logoUrl, setLogoUrl] = React.useState(restaurant.logo_url ?? "");
  const [brandColor, setBrandColor] = React.useState(restaurant.brand_color);
  const [currency, setCurrency] = React.useState(restaurant.currency);
  const [taxPct, setTaxPct] = React.useState(
    String(Math.round(restaurant.tax_rate * 10000) / 100)
  );
  const [servicePct, setServicePct] = React.useState(
    String(Math.round(restaurant.service_charge_rate * 10000) / 100)
  );
  const [allowPayAtTable, setAllowPayAtTable] = React.useState(
    restaurant.allow_pay_at_table
  );
  const [defaultLocale, setDefaultLocale] = React.useState(
    restaurant.default_locale
  );
  const [supportedLocales, setSupportedLocales] = React.useState<string[]>(
    restaurant.supported_locales
  );
  const [openingHours, setOpeningHours] = React.useState<
    Record<string, OpeningHourDay>
  >(restaurant.opening_hours);
  const [soundEnabled, setSoundEnabled] = React.useState(
    restaurant.notification_prefs?.sound_enabled ?? true
  );
  const [webPushEnabled, setWebPushEnabled] = React.useState(
    restaurant.notification_prefs?.web_push_enabled ?? true
  );
  const [telegramEnabled, setTelegramEnabled] = React.useState(
    restaurant.notification_prefs?.telegram_enabled ?? false
  );
  const [telegramChatId, setTelegramChatId] = React.useState(
    restaurant.telegram_chat_id ?? ""
  );

  const [saving, setSaving] = React.useState(false);
  const [uploadingLogo, setUploadingLogo] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);

  // Staff team state
  const [members, setMembers] = React.useState<RestaurantMember[]>(initialMembers);
  const [staffEmail, setStaffEmail] = React.useState("");
  const [staffName, setStaffName] = React.useState("");
  const [staffRole, setStaffRole] = React.useState<StaffRole>("staff");
  const [addingStaff, setAddingStaff] = React.useState(false);

  const canManageTeam =
    currentUserRole === "owner" || currentUserRole === "super_admin";

  async function handleLogoUpload(file: File | undefined) {
    if (!file) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "restaurant-logos");
      const res = await fetch(`/api/admin/${restaurant.slug}/upload`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setLogoUrl(data.url);
      }
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/${restaurant.slug}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description_i18n: { en: descEn.trim(), am: descAm.trim() },
          logo_url: logoUrl || null,
          brand_color: brandColor,
          currency: currency.trim().toUpperCase(),
          tax_rate: (Number.parseFloat(taxPct) || 0) / 100,
          service_charge_rate: (Number.parseFloat(servicePct) || 0) / 100,
          allow_pay_at_table: allowPayAtTable,
          default_locale: defaultLocale,
          supported_locales: supportedLocales,
          opening_hours: openingHours,
          notification_prefs: {
            sound_enabled: soundEnabled,
            web_push_enabled: webPushEnabled,
            telegram_enabled: telegramEnabled,
          },
          telegram_chat_id: telegramChatId.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save settings");
      setStatusMsg("Settings saved successfully.");
      router.refresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    setAddingStaff(true);
    try {
      const res = await fetch(`/api/admin/${restaurant.slug}/staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: staffEmail.trim(),
          display_name: staffName.trim(),
          role: staffRole,
        }),
      });
      const data = await res.json();
      if (res.ok && data.member) {
        setMembers((prev) => [
          ...prev.filter((m) => m.id !== data.member.id),
          data.member,
        ]);
        setStaffEmail("");
        setStaffName("");
      }
    } finally {
      setAddingStaff(false);
    }
  }

  async function handleRemoveStaff(memberId: string) {
    const res = await fetch(
      `/api/admin/${restaurant.slug}/staff?memberId=${encodeURIComponent(memberId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Restaurant Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure branding, tax &amp; service charge, opening hours,
          languages, alerts, and staff permissions.
        </p>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile &amp; Branding</CardTitle>
            <CardDescription>
              Applied immediately to your customer QR menu at /r/{restaurant.slug}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Restaurant Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Brand Color</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="h-11 w-14 rounded-xl border border-input bg-card p-1 cursor-pointer"
                  />
                  <Input
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Tagline (English)</Label>
                <Input
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Tagline (Amharic)</Label>
                <Input
                  value={descAm}
                  onChange={(e) => setDescAm(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center gap-4 pt-2">
              {logoUrl && (
                <img
                  src={logoUrl}
                  alt={name}
                  className="h-14 w-14 rounded-2xl object-cover border border-border"
                />
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-muted/50 px-3.5 py-2 text-xs font-semibold hover:bg-muted">
                {uploadingLogo ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                Upload New Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleLogoUpload(e.target.files?.[0])}
                />
              </label>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Billing, Currency &amp; Languages</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Currency</Label>
                <Input
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  placeholder="ETB"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Tax Rate (%)</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={taxPct}
                  onChange={(e) => setTaxPct(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Service Charge (%)</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={servicePct}
                  onChange={(e) => setServicePct(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={allowPayAtTable}
                  onChange={(e) => setAllowPayAtTable(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                Allow &ldquo;Pay at Table&rdquo; option
              </label>

              <div className="flex items-center gap-2 text-sm">
                <span>Default Language:</span>
                <select
                  value={defaultLocale}
                  onChange={(e) => setDefaultLocale(e.target.value)}
                  className="h-9 rounded-lg border border-input bg-card px-2.5 text-xs"
                >
                  {supportedLocales.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {["en", "am", "ar"].map((loc) => {
                const active = supportedLocales.includes(loc);
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() =>
                      setSupportedLocales((prev) =>
                        active
                          ? prev.length > 1
                            ? prev.filter((x) => x !== loc)
                            : prev
                          : [...prev, loc]
                      )
                    }
                    className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                      active
                        ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {loc === "en"
                      ? "English (EN)"
                      : loc === "am"
                        ? "Amharic (አማ)"
                        : "Arabic (RTL)"}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Opening Hours &amp; Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              {DAYS.map((day) => {
                const cfg = openingHours[day] ?? {
                  open: "08:00",
                  close: "22:00",
                  closed: false,
                };
                return (
                  <div
                    key={day}
                    className="flex flex-wrap items-center gap-3 text-xs"
                  >
                    <span className="w-10 font-bold uppercase">{day}</span>
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={cfg.closed}
                        onChange={(e) =>
                          setOpeningHours((prev) => ({
                            ...prev,
                            [day]: { ...cfg, closed: e.target.checked },
                          }))
                        }
                      />
                      Closed
                    </label>
                    {!cfg.closed && (
                      <>
                        <Input
                          type="time"
                          className="h-8 w-32 text-xs"
                          value={cfg.open}
                          onChange={(e) =>
                            setOpeningHours((prev) => ({
                              ...prev,
                              [day]: { ...cfg, open: e.target.value },
                            }))
                          }
                        />
                        <span>to</span>
                        <Input
                          type="time"
                          className="h-8 w-32 text-xs"
                          value={cfg.close}
                          onChange={(e) =>
                            setOpeningHours((prev) => ({
                              ...prev,
                              [day]: { ...cfg, close: e.target.value },
                            }))
                          }
                        />
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="border-t border-border pt-4 space-y-3">
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={soundEnabled}
                    onChange={(e) => setSoundEnabled(e.target.checked)}
                  />
                  Repeating Sound Alert
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={webPushEnabled}
                    onChange={(e) => setWebPushEnabled(e.target.checked)}
                  />
                  Browser Web Push
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={telegramEnabled}
                    onChange={(e) => setTelegramEnabled(e.target.checked)}
                  />
                  Forward Orders to Telegram
                </label>
              </div>
              {telegramEnabled && (
                <div className="max-w-sm space-y-1">
                  <Label className="text-xs">Telegram Chat ID</Label>
                  <Input
                    placeholder="-1001234567890"
                    value={telegramChatId}
                    onChange={(e) => setTelegramChatId(e.target.value)}
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {statusMsg && (
          <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            {statusMsg}
          </p>
        )}

        <Button type="submit" disabled={saving}>
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Settings
        </Button>
      </form>

      {/* Staff Roles */}
      {canManageTeam && (
        <Card>
          <CardHeader>
            <CardTitle>Staff &amp; Role Access</CardTitle>
            <CardDescription>
              Assign Owner, Manager, or Kitchen/Waiter Staff permissions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={handleAddStaff}
              className="grid gap-2 sm:grid-cols-4 items-end"
            >
              <Input
                type="email"
                placeholder="staff@restaurant.com"
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                required
              />
              <Input
                placeholder="Full name"
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                required
              />
              <select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as StaffRole)}
                className="h-11 rounded-xl border border-input bg-card px-3 text-sm"
              >
                <option value="staff">Kitchen / Waiter</option>
                <option value="manager">Manager</option>
                <option value="owner">Owner</option>
              </select>
              <Button type="submit" disabled={addingStaff}>
                <Plus className="h-4 w-4" />
                Add Member
              </Button>
            </form>

            <div className="divide-y divide-border rounded-xl border border-border">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold">{m.display_name}</p>
                    <Badge variant="outline" className="capitalize mt-0.5">
                      {m.role}
                    </Badge>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => handleRemoveStaff(m.id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
