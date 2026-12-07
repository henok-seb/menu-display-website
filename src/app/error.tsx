"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("App Error Boundary:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 text-center space-y-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-600">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        An unexpected error occurred. You can safely retry loading this page.
      </p>
      <Button type="button" onClick={reset}>
        <RotateCcw className="h-4 w-4" />
        Try Again
      </Button>
    </div>
  );
}
