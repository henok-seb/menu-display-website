import { requireRestaurantAccess } from "@/lib/auth/session";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function AdminOverviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { restaurant, role } = await requireRestaurantAccess(slug);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {restaurant.name} Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Authenticated as <span className="capitalize font-medium">{role}</span> ·
            Currency: {restaurant.currency}
          </p>
        </div>
        <Badge variant="success">{restaurant.subscription_status}</Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Tax &amp; Service Charge</CardDescription>
            <CardTitle>
              {(Number(restaurant.tax_rate) * 100).toFixed(0)}% Tax /{" "}
              {(Number(restaurant.service_charge_rate) * 100).toFixed(0)}% Service
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Configured per venue in Settings.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Languages</CardDescription>
            <CardTitle>{restaurant.supported_locales.join(", ").toUpperCase()}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Default locale: {restaurant.default_locale.toUpperCase()}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Pay at Table</CardDescription>
            <CardTitle>{restaurant.allow_pay_at_table ? "Enabled" : "Disabled"}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Payment adapter hooks ready.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
