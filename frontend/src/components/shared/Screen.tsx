import type { ReactNode } from "react"

type ScreenProps = {
  section: string
  title: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
}

export function Screen({ section, title, subtitle, actions, children }: ScreenProps) {
  // The eyebrow only earns its line when it says something the title doesn't.
  const showSection = section.trim().toLowerCase() !== title.trim().toLowerCase()

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b pb-3">
        <div className="min-w-0">
          {showSection && (
            <p className="text-muted-foreground text-[10px] tracking-[0.22em] uppercase">
              {section}
            </p>
          )}
          <h1 className="font-heading text-xl leading-tight font-normal tracking-[0.12em] uppercase">
            {title}
          </h1>
          {subtitle && <p className="text-muted-foreground mt-0.5 text-xs">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  )
}
