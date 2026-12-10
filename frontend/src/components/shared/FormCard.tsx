import { use } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { SelectOption } from "@/lib/enums"
import { FieldErrorsContext } from "@/lib/form"

export type FormFieldConfig = {
  label: string
  /** The API field this input maps to; also how server errors find it. */
  name?: string
  type?: "text" | "number" | "date" | "time" | "email" | "tel" | "password" | "select" | "textarea"
  value?: string
  placeholder?: string
  /**
   * For selects. Use { value, label } so the API receives the enum VALUE
   * ("bank_transfer") while the user sees the label ("Bank transfer").
   * Build them with toOptions() from lib/enums. For records (customers,
   * wearers...) the value is the integer id as a string.
   * A plain string is used as both value and label.
   */
  options?: (string | SelectOption)[]
  /** Mirrors the backend validator. Enforced by the browser on submit. */
  required?: boolean
  min?: number
  max?: number
  step?: number | "any"
  maxLength?: number
  minLength?: number
  /** Free text with these suggestions. */
  suggestions?: string[]
  disabled?: boolean
  onChange?: (value: string) => void
  /** Short rule shown under the input, e.g. "Required for standard sizing". */
  hint?: string
}

function fieldId(field: FormFieldConfig): string {
  return field.name ?? field.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")
}

const toOption = (option: string | SelectOption): SelectOption =>
  typeof option === "string" ? { value: option, label: option } : option

const controlClass =
  "w-full rounded-sm border border-input bg-card px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

/** A group of inputs. Place it inside a <FormScreen>, which reads and saves them. */
export function FormCard({ title, fields }: { title?: string; fields: FormFieldConfig[] }) {
  const errors = use(FieldErrorsContext)

  return (
    <Card>
      {title && (
        <CardHeader>
          <CardTitle className="font-heading text-lg font-normal tracking-[0.12em] uppercase">{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((field) => {
          const { label, name, type = "text", value, placeholder, options, required, min, max, step, maxLength, minLength, suggestions, disabled, onChange, hint } = field
          const id = fieldId(field)
          const error = name ? errors[name] : undefined
          const hintId = hint || error ? `${id}-hint` : undefined
          return (
            <div key={id} className={type === "textarea" ? "space-y-1.5 sm:col-span-2 lg:col-span-3" : "space-y-1.5"}>
              <Label htmlFor={id} className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
                {label}
                {required && <span aria-hidden="true"> *</span>}
              </Label>
              {type === "select" ? (
                <select
                  id={id}
                  name={name}
                  defaultValue={value}
                  required={required}
                  disabled={disabled}
                  aria-invalid={Boolean(error)}
                  onChange={(event) => onChange?.(event.target.value)}
                  aria-describedby={hintId}
                  className={`h-9 ${controlClass}`}
                >
                  {options?.map(toOption).map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : type === "textarea" ? (
                <textarea
                  id={id}
                  name={name}
                  defaultValue={value}
                  placeholder={placeholder}
                  required={required}
                  disabled={disabled}
                  aria-invalid={Boolean(error)}
                  onChange={(event) => onChange?.(event.target.value)}
                  maxLength={maxLength}
                  aria-describedby={hintId}
                  rows={3}
                  className={`py-1.5 ${controlClass}`}
                />
              ) : (
                <Input
                  id={id}
                  name={name}
                  type={type}
                  defaultValue={value}
                  placeholder={placeholder}
                  required={required}
                  disabled={disabled}
                  aria-invalid={Boolean(error)}
                  onChange={(event) => onChange?.(event.target.value)}
                  min={min}
                  max={max}
                  step={step}
                  maxLength={maxLength}
                  minLength={minLength}
                  list={suggestions && `${id}-options`}
                  aria-describedby={hintId}
                />
              )}
              {suggestions && (
                <datalist id={`${id}-options`}>
                  {suggestions.map((suggestion) => (
                    <option key={suggestion} value={suggestion} />
                  ))}
                </datalist>
              )}
              {(error || hint) && (
                <p id={hintId} className={`text-[11px] ${error ? "text-destructive" : "text-muted-foreground"}`}>
                  {error ?? hint}
                </p>
              )}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
