"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { buildTableQrUrl, generateQrDataUrl } from "@/lib/qr/qr-export";
import { Button } from "@/components/ui/button";
import type { Restaurant, TableRecord } from "@/types/database";

export function PrintQrSheetClient({
  restaurant,
  tables,
}: {
  restaurant: Restaurant;
  tables: TableRecord[];
}) {
  const [baseUrl, setBaseUrl] = React.useState(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  );
  const [qrMap, setQrMap] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : baseUrl;
    setBaseUrl(origin);

    Promise.all(
      tables
        .filter((t) => t.is_active)
        .map(async (t) => {
          const url = buildTableQrUrl(origin, restaurant.slug, t.qr_token);
          const dataUrl = await generateQrDataUrl(url, "#111827");
          return [t.id, dataUrl] as const;
        })
    ).then((entries) => {
      setQrMap(Object.fromEntries(entries));
    });
  }, [tables, restaurant.slug, baseUrl]);

  const activeTables = tables.filter((t) => t.is_active);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          href={`/admin/${restaurant.slug}/tables`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tables &amp; QR
        </Link>

        <Button type="button" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print / Save as PDF
        </Button>
      </div>

      {/* A4 Print Sheet Grid (2 columns x 3 rows per page) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 print:grid-cols-2 print:gap-4 bg-white p-4 sm:p-8 rounded-2xl text-zinc-900 print:p-0">
        {activeTables.map((table) => (
          <div
            key={table.id}
            className="flex flex-col items-center justify-between rounded-2xl border-2 border-zinc-200 overflow-hidden break-inside-avoid"
          >
            <div
              className="w-full px-4 py-3 text-center text-white flex items-center justify-center gap-2.5"
              style={{ backgroundColor: restaurant.brand_color }}
            >
              {restaurant.logo_url && (
                <img
                  src={restaurant.logo_url}
                  alt={restaurant.name}
                  className="h-7 w-7 rounded-lg object-cover bg-white/20"
                />
              )}
              <span className="font-extrabold tracking-tight text-base">
                {restaurant.name}
              </span>
            </div>

            <div className="p-5 flex flex-col items-center space-y-3">
              {qrMap[table.id] ? (
                <img
                  src={qrMap[table.id]}
                  alt={`Table ${table.table_number} QR`}
                  className="h-44 w-44"
                />
              ) : (
                <div className="h-44 w-44 bg-zinc-100 rounded-xl" />
              )}

              <div className="text-center space-y-0.5">
                <p className="text-xl font-black tracking-tight">
                  TABLE {table.table_number}
                </p>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  Scan to view menu &amp; order
                </p>
                {(table.label || table.zone) && (
                  <p className="text-[11px] text-zinc-400">
                    {[table.label, table.zone].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
