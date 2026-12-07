import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";

export default function RestaurantNotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 text-center space-y-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
        <UtensilsCrossed className="h-6 w-6 text-muted-foreground" />
      </div>
      <h1 className="text-2xl font-bold tracking-tight">Menu Not Found</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        This restaurant QR link is inactive or does not exist. Please check with
        your server or scan the table QR code again.
      </p>
      <Link
        href="/"
        className="inline-flex h-10 items-center rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white"
      >
        Back to BistroFlow
      </Link>
    </div>
  );
}
