"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminSectionError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
      <h2 className="text-lg font-bold">Unable to load dashboard section</h2>
      <p className="text-xs text-muted-foreground">{error.message}</p>
      <Button type="button" size="sm" onClick={reset}>
        <RotateCcw className="h-4 w-4" />
        Retry
      </Button>
    </div>
  );
}
