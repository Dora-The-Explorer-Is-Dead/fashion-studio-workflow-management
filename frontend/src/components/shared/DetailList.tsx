import { Card, CardContent } from "@/components/ui/card"

/**
 * Label / value pairs. Values are plain strings: format API values before
 * passing them in (formatDate, formatMoney...), and render null as "—".
 */
export function DetailList({ items }: { items: { label: string; value: string }[] }) {
  return (
    <Card>
      <CardContent>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.label}>
              <dt className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">{item.label}</dt>
              <dd className="mt-1 whitespace-pre-line">{item.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}
