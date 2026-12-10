import { Card, CardContent } from "@/components/ui/card"

/**
 * Headline figures. Values are strings, so format numbers first. Money that
 * the API does not return (order totals, balances) comes from
 * summariseOrder() in lib/format; dashboard figures map to view v_studio_dashboard.
 */
export function StatCards({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent>
            <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">{item.label}</p>
            <p className="mt-2 font-heading text-3xl">{item.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
