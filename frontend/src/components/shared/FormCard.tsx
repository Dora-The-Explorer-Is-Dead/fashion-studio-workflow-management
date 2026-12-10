import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { SelectOption } from "@/lib/enums"

export type FormFieldConfig = {
  label: string
  /**
   * The request-body key this input maps to, spelled exactly as the API
   * expects it (camelCase), e.g. "fullName", "agreedPrice", "paymentMethod".
   * It is rendered as the input's `name`, so wrapping the card in a <form>
   * and reading `new FormData(form)` yields the payload keys directly, and an
   * ApiError's fieldErrors[name] can be shown under the matching input.
   * Values from FormData are strings: convert numbers with Number() and send
   * empty optional fields as null before posting.
   */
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

/**
 * Placeholder form: inputs are editable but nothing is validated or saved yet.
 *
 * TO CONNECT IT: wrap the card in <form onSubmit={...}>, build the payload from
 * FormData using each field's `name`, call the matching function in
 * services/resources.ts, and replace the page's demoSave ActionButton with a
 * real submit button. Each page's comments list the endpoint and payload.
 */
export function FormCard({ title, fields }: { title?: string; fields: FormFieldConfig[] }) {
  return (
    <Card>
      {title && (
        <CardHeader>
          <CardTitle className="font-heading text-lg font-normal tracking-[0.12em] uppercase">{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((field) => {
          const { label, name, type = "text", value, placeholder, options, required, min, max, step, maxLength, hint } = field
          const id = fieldId(field)
          const hintId = hint ? `${id}-hint` : undefined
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
                  min={min}
                  max={max}
                  step={step}
                  maxLength={maxLength}
                  aria-describedby={hintId}
                />
              )}
              {hint && (
                <p id={hintId} className="text-[11px] text-muted-foreground">
                  {hint}
                </p>
              )}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
