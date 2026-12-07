"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CustomerMenuError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 text-center space-y-4">
      <h1 className="text-xl font-bold">Menu temporarily unavailable</h1>
      <p className="max-w-xs text-sm text-muted-foreground">
        Please check your connection or rescan the table QR code.
      </p>
      <Button type="button" onClick={reset}>
        <RotateCcw className="h-4 w-4" />
        Reload Menu
      </Button>
    </div>
  );
}
