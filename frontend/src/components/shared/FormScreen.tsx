import { useState, type FormEvent, type ReactNode } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { CommandButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { errorMessage, refreshAll } from "@/lib/data"
import { FieldErrorsContext, FormValues } from "@/lib/form"
import { ApiError } from "@/services/api"

type FormScreenProps = {
  section: string
  title: string
  subtitle?: string
  submitLabel: string
  /** A second submit button; onSubmit receives "alternate" when it is used. */
  alternateLabel?: string
  actions?: ReactNode
  /** Save, then return the path to open. */
  onSubmit: (values: FormValues, button: string) => Promise<string>
  /** Leave out when a procedure already reports what it did. */
  success?: string
  children: ReactNode
}

/** A screen that is one form: saves, shows errors, then moves on. */
export function FormScreen({ submitLabel, alternateLabel, actions, onSubmit, success, children, ...screen }: FormScreenProps) {
  const [error, setError] = useState<unknown>(null)
  const [saving, setSaving] = useState(false)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    const values = new FormValues(event.currentTarget)
    setSaving(true)
    setError(null)
    try {
      const path = await onSubmit(values, submitter?.value ?? "")
      if (success) toast.success(success)
      void refreshAll(queryClient)
      navigate(path)
    } catch (failure) {
      setError(failure)
    } finally {
      setSaving(false)
    }
  }

  const fieldErrors = error instanceof ApiError ? error.fieldErrors : {}

  return (
    <form onSubmit={handleSubmit}>
      <Screen
        {...screen}
        actions={
          <>
            {actions}
            {alternateLabel && (
              <CommandButton type="submit" value="alternate" variant="outline" disabled={saving}>
                {alternateLabel}
              </CommandButton>
            )}
            <CommandButton type="submit" disabled={saving}>
              {saving ? "Saving…" : submitLabel}
            </CommandButton>
          </>
        }
      >
        {error !== null && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {errorMessage(error)}
          </p>
        )}
        <FieldErrorsContext value={fieldErrors}>{children}</FieldErrorsContext>
      </Screen>
    </form>
  )
}
