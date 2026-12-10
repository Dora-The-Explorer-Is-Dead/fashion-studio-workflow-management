type Row = Record<string, unknown>;

/**
 * snake_case columns -> camelCase keys, so a view can be returned with
 * SELECT *. Only column names change: JSONB values are left untouched.
 */
export function camelRow(row: Row): Row {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key.replace(/_([a-z0-9])/g, (_, letter: string) => letter.toUpperCase()),
      value,
    ]),
  );
}

export const camelRows = (rows: Row[]) => rows.map(camelRow);
