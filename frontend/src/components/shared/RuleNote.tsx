// The wireframes' "Workflow rule" boxes. Set to false to hide them everywhere.
const SHOW_RULES = true

export function RuleNote({ text, label = "Workflow rule" }: { text: string; label?: string }) {
  if (!SHOW_RULES) return null

  return (
    <div className="rounded-xl bg-accent p-4">
      <p className="text-xs font-semibold tracking-wide text-primary uppercase">{label}</p>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
    </div>
  )
}
