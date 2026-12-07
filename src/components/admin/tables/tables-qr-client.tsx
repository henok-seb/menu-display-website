"use client";

import * as React from "react";
import Link from "next/link";
import {
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  buildTableQrUrl,
  generateQrDataUrl,
  generateQrSvgString,
  svgStringToPngBlob,
} from "@/lib/qr/qr-export";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import type { Restaurant, TableRecord } from "@/types/database";

function TableQrCard({
  table,
  restaurant,
  baseUrl,
  onRegenerate,
  onDelete,
}: {
  table: TableRecord;
  restaurant: Restaurant;
  baseUrl: string;
  onRegenerate: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [qrDataUrl, setQrDataUrl] = React.useState<string>("");
  const [regenerating, setRegenerating] = React.useState(false);

  const tableUrl = buildTableQrUrl(baseUrl, restaurant.slug, table.qr_token);

  React.useEffect(() => {
    generateQrDataUrl(tableUrl, restaurant.brand_color).then(setQrDataUrl);
  }, [tableUrl, restaurant.brand_color]);

  function triggerDownload(blob: Blob, filename: string) {
    const a = document.createElement("a");
    const objUrl = URL.createObjectURL(blob);
    a.href = objUrl;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
  }

  async function handleDownloadPng() {
    const svg = await generateQrSvgString(tableUrl, restaurant.brand_color);
    const pngBlob = await svgStringToPngBlob(svg, 640);
    triggerDownload(pngBlob, `${restaurant.slug}-table-${table.table_number}.png`);
  }

  async function handleDownloadSvg() {
    const svg = await generateQrSvgString(tableUrl, restaurant.brand_color);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    triggerDownload(blob, `${restaurant.slug}-table-${table.table_number}.svg`);
  }

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 space-y-3 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-extrabold">Table {table.table_number}</h3>
            <Badge variant={table.is_active ? "success" : "outline"}>
              v{table.token_version}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {[table.label, table.zone, `${table.capacity} seats`]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Delete table"
          onClick={() => onDelete(table.id)}
        >
          <Trash2 className="h-4 w-4 text-red-500" />
        </Button>
      </div>

      <div className="flex justify-center rounded-xl border border-border bg-white p-3">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`QR code for Table ${table.table_number}`}
            className="h-40 w-40"
          />
        ) : (
          <div className="h-40 w-40 animate-pulse rounded-lg bg-zinc-200" />
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!qrDataUrl}
          onClick={handleDownloadPng}
        >
          <Download className="h-3.5 w-3.5" />
          PNG
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleDownloadSvg}
        >
          <Download className="h-3.5 w-3.5" />
          SVG
        </Button>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
        <a
          href={tableUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Preview Menu
        </a>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 text-xs"
          disabled={regenerating}
          onClick={async () => {
            if (
              !confirm(
                `Regenerate QR token for Table ${table.table_number}? Old printed QR codes will stop working.`
              )
            )
              return;
            setRegenerating(true);
            try {
              await onRegenerate(table.id);
            } finally {
              setRegenerating(false);
            }
          }}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${regenerating ? "animate-spin" : ""}`}
          />
          Rotate Token
        </Button>
      </div>
    </article>
  );
}

export function TablesQrClient({
  restaurant,
  initialTables,
}: {
  restaurant: Restaurant;
  initialTables: TableRecord[];
}) {
  const [tables, setTables] = React.useState<TableRecord[]>(initialTables);
  const [tableNumber, setTableNumber] = React.useState("");
  const [label, setLabel] = React.useState("");
  const [zone, setZone] = React.useState("Main Floor");
  const [capacity, setCapacity] = React.useState("4");
  const [creating, setCreating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [baseUrl, setBaseUrl] = React.useState(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  );

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      setBaseUrl(window.location.origin);
    }
  }, []);

  async function handleCreateTable(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch(`/api/admin/${restaurant.slug}/tables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table_number: tableNumber.trim(),
          label: label.trim(),
          zone: zone.trim(),
          capacity: Number.parseInt(capacity, 10) || 4,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not add table");
      setTables((prev) => [...prev, data.table]);
      setTableNumber("");
      setLabel("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create table");
    } finally {
      setCreating(false);
    }
  }

  async function handleRegenerate(id: string) {
    const res = await fetch(
      `/api/admin/${restaurant.slug}/tables/${id}/regenerate`,
      { method: "POST" }
    );
    const data = await res.json();
    if (res.ok && data.table) {
      setTables((prev) => prev.map((t) => (t.id === id ? data.table : t)));
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this table?")) return;
    const res = await fetch(`/api/admin/${restaurant.slug}/tables/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setTables((prev) => prev.filter((t) => t.id !== id));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Tables &amp; QR Generator
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage dining tables, rotate cryptographic QR tokens, and print table
            cards.
          </p>
        </div>

        <Link
          href={`/admin/${restaurant.slug}/tables/print`}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white shadow-sm hover:opacity-92"
        >
          <FileText className="h-4 w-4" />
          Print-Ready A4 QR Sheet / PDF
        </Link>
      </div>

      {/* Add Table Form */}
      <form
        onSubmit={handleCreateTable}
        className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-5 items-end"
      >
        <div>
          <Label className="text-xs">Table #</Label>
          <Input
            className="mt-1 h-10"
            placeholder="05"
            value={tableNumber}
            onChange={(e) => setTableNumber(e.target.value)}
            required
          />
        </div>
        <div>
          <Label className="text-xs">Label (optional)</Label>
          <Input
            className="mt-1 h-10"
            placeholder="Window Booth"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>
        <div>
          <Label className="text-xs">Zone</Label>
          <Input
            className="mt-1 h-10"
            placeholder="Main Floor"
            value={zone}
            onChange={(e) => setZone(e.target.value)}
          />
        </div>
        <div>
          <Label className="text-xs">Seats</Label>
          <Input
            type="number"
            min="1"
            className="mt-1 h-10"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={creating} className="h-10">
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Add Table
        </Button>
      </form>

      {error && (
        <div className="rounded-xl bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {tables.map((table) => (
          <TableQrCard
            key={table.id}
            table={table}
            restaurant={restaurant}
            baseUrl={baseUrl}
            onRegenerate={handleRegenerate}
            onDelete={handleDelete}
          />
        ))}
      </div>
    </div>
  );
}
