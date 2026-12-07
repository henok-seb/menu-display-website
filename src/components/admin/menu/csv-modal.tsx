"use client";

import * as React from "react";
import { Download, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CsvModalProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
  slug: string;
}

export function CsvModal({ open, onClose, onImported, slug }: CsvModalProps) {
  const [csvText, setCsvText] = React.useState("");
  const [importing, setImporting] = React.useState(false);
  const [status, setStatus] = React.useState<string | null>(null);

  if (!open) return null;

  async function handleFileSelect(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
  }

  async function handleImport() {
    if (!csvText.trim()) return;
    setImporting(true);
    setStatus(null);
    try {
      const res = await fetch(`/api/admin/${slug}/menu/csv`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: csvText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed");
      setStatus(`Imported ${data.importedCount} items cleanly.`);
      onImported();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "CSV import failed");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Bulk CSV Import / Export</h2>
          <Button type="button" variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 p-3">
          <div className="text-xs">
            <p className="font-semibold">Export Current Menu</p>
            <p className="text-muted-foreground">Download all categories &amp; items as CSV</p>
          </div>
          <a
            href={`/api/admin/${slug}/menu/csv`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold hover:bg-muted"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Import CSV File or Paste Rows</span>
            <label className="cursor-pointer text-xs font-semibold text-[var(--brand-primary)] hover:underline">
              Choose .csv file
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />
            </label>
          </div>
          <textarea
            rows={6}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="category_slug,category_name_en,menu_type,name_en,name_am,description_en,description_am,price,is_sold_out,is_popular,is_chef_special,is_new"
            className="w-full rounded-xl border border-input bg-background p-3 font-mono text-xs"
          />
          {status && <p className="text-xs font-medium">{status}</p>}
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            type="button"
            onClick={handleImport}
            disabled={importing || !csvText.trim()}
          >
            {importing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Import Rows
          </Button>
        </div>
      </div>
    </div>
  );
}
