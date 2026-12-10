import { createContext } from "react"

/** Server-side messages for the current form, keyed by field name. */
export const FieldErrorsContext = createContext<Record<string, string>>({})

/** Reads a submitted form, turning empty inputs into null. */
export class FormValues {
  private readonly data: FormData

  constructor(form: HTMLFormElement) {
    this.data = new FormData(form)
  }

  /** Trimmed text, or null when empty. */
  text(name: string): string | null {
    const value = this.data.get(name)
    return typeof value === "string" && value.trim() !== "" ? value.trim() : null
  }

  /** Never trimmed: spaces are part of a password. */
  password(name: string): string | null {
    const value = this.data.get(name)
    return typeof value === "string" && value !== "" ? value : null
  }

  /** For required fields, which the browser has already checked. */
  required<T extends string = string>(name: string): T {
    return (this.text(name) ?? "") as T
  }

  /** Numbers and record ids. */
  number(name: string): number | null {
    const value = this.text(name)
    return value === null ? null : Number(value)
  }

  /** Every ticked checkbox that shares a name. */
  ids(name: string): number[] {
    return this.data.getAll(name).map(Number)
  }

  /** The named numeric fields that were filled in. */
  numbers(names: readonly string[]): Record<string, number> {
    return Object.fromEntries(
      names.flatMap((name) => {
        const value = this.number(name)
        return value === null ? [] : [[name, value]]
      }),
    )
  }
}

export const GARMENT_FIELDS = [
  { name: "chest", label: "Chest" },
  { name: "waist", label: "Waist" },
  { name: "hip", label: "Hip" },
  { name: "shoulder", label: "Shoulder" },
  { name: "sleeveLength", label: "Sleeve length" },
  { name: "shirtLength", label: "Shirt length" },
] as const

export const GARMENT_FIELD_NAMES = GARMENT_FIELDS.map((field) => field.name)
