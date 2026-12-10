import { useState, type ReactNode } from "react"
import { Link } from "react-router-dom"

import { StatusBadge } from "@/components/shared/StatusBadge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { statusLabel } from "@/lib/enums"

/**
 * One column. Written as a union over the row's keys so `format` receives the
 * exact type of its own field: `{ key: "requiredDate", format: formatDate }`
 * typechecks with no casts.
 */
export type Column<T> = {
  [K in keyof T & string]: {
    /** Field on the row, named exactly as the API names it (camelCase). */
    key: K
    header: string
    /** "status" renders the raw enum value as a StatusBadge. */
    as?: "status"
    /**
     * Turn the raw API value into what the cell shows, e.g. formatDate or
     * formatMoney from lib/format. Rows stay in API shape; only the cell changes.
     * Return a string where possible: it is also what the search box matches.
     */
    format?: (value: T[K], row: T) => ReactNode
  }
}[keyof T & string]

/** Call a column's formatter. TS cannot correlate key and value across the union. */
function applyFormat<T>(column: Column<T>, row: T): ReactNode {
  const format = column.format as ((value: unknown, row: T) => ReactNode) | undefined
  return format ? format(row[column.key], row) : undefined
}

type TableCardProps<T> = {
  title: string
  columns: Column<T>[]
  rows: T[]
  /** Link for the first cell of each row. Build it from the row's integer id. */
  rowLink?: (row: T) => string
  /** Filters the loaded rows in the browser. */
  searchable?: boolean
  /** Columns that get a drop-down filter, built from the loaded rows. */
  filters?: (keyof T & string)[]
  /** Buttons at the end of each row. */
  rowActions?: (row: T) => ReactNode
  /** Controls beside the search box, e.g. a date filter. */
  toolbar?: ReactNode
  footer?: { label: string; value: string }
  /** Shown when there are no rows at all (as opposed to no search matches). */
  emptyMessage?: string
}

function plainText(value: unknown): string {
  if (value === null || value === undefined) return ""
  return typeof value === "number" ? value.toLocaleString("en-US") : String(value)
}

export function TableCard<T extends object>({
  title,
  columns,
  rows,
  rowLink,
  searchable,
  filters = [],
  rowActions,
  toolbar,
  footer,
  emptyMessage = "No records yet",
}: TableCardProps<T>) {
  const [query, setQuery] = useState("")
  const [chosen, setChosen] = useState<Record<string, string>>({})

  // The text a user sees in a cell, so searching "in production" finds
  // "in_production" and searching "Dec" finds an ISO date.
  const cellText = (row: T, column: Column<T>): string => {
    const value = row[column.key]
    if (column.format) {
      const shown = applyFormat(column, row)
      if (typeof shown === "string" || typeof shown === "number") return String(shown)
    }
    if (column.as === "status") return statusLabel(String(value))
    return plainText(value)
  }

  const needle = query.trim().toLowerCase()
  const filterColumns = columns.filter((column) => filters.includes(column.key))
  const filtered = rows.filter((row) =>
    filterColumns.every((column) => !chosen[column.key] || cellText(row, column) === chosen[column.key]),
  )
  const visible = needle
    ? filtered.filter((row) => columns.some((column) => cellText(row, column).toLowerCase().includes(needle)))
    : filtered

  const renderCell = (row: T, column: Column<T>, index: number): ReactNode => {
    const value = row[column.key]
    if (column.as === "status") return <StatusBadge status={String(value)} />
    const content = column.format ? applyFormat(column, row) : plainText(value) || "—"
    if (index === 0 && rowLink) {
      return (
        <Link
          to={rowLink(row)}
          className="font-medium underline decoration-border underline-offset-4 hover:decoration-foreground"
        >
          {content}
        </Link>
      )
    }
    return content
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle className="font-heading text-lg font-normal tracking-[0.12em] uppercase">{title}</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          {toolbar}
          {filterColumns.map((column) => (
            <select
              key={column.key}
              aria-label={`Filter by ${column.header.toLowerCase()}`}
              value={chosen[column.key] ?? ""}
              onChange={(event) => setChosen({ ...chosen, [column.key]: event.target.value })}
              className="h-9 rounded-sm border border-input bg-card px-2 text-sm"
            >
              <option value="">{column.header}: all</option>
              {[...new Set(rows.map((row) => cellText(row, column)))].sort().map((text) => (
                <option key={text}>{text}</option>
              ))}
            </select>
          ))}
          {searchable && (
            <Input
              type="search"
              aria-label={`Search ${title.toLowerCase()}`}
              placeholder="Search..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full sm:w-60"
            />
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader className="bg-accent [&_th]:text-[11px] [&_th]:font-medium [&_th]:tracking-[0.14em] [&_th]:uppercase">
            <TableRow>
              {columns.map((column) => (
                <TableHead key={column.key}>{column.header}</TableHead>
              ))}
              {rowActions && <TableHead className="sr-only">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row, rowIndex) => (
              <TableRow key={rowIndex}>
                {columns.map((column, index) => (
                  <TableCell key={column.key}>{renderCell(row, column, index)}</TableCell>
                ))}
                {rowActions && <TableCell className="text-right">{rowActions(row)}</TableCell>}
              </TableRow>
            ))}
            {visible.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length + 1} className="py-8 text-center text-muted-foreground">
                  {rows.length === 0 ? emptyMessage : "No records match your search"}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          {footer && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={columns.length - 1}>{footer.label}</TableCell>
                <TableCell>{footer.value}</TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </CardContent>
    </Card>
  )
}
