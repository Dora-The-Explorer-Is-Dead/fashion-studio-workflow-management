import { writeQuery } from "../config/database.js";
import { AppError } from "../middleware/error-handler.js";

/** Records that may be deleted while nothing refers to them. */
const DELETABLE = {
  customer: { table: "customer", key: "customer_id" },
  collection: { table: "collection", key: "collection_id" },
  article: { table: "article", key: "article_id" },
  chartSize: { table: "size_chart_size", key: "size_chart_size_id" },
  material: { table: "material", key: "material_id" },
  supplier: { table: "supplier", key: "supplier_id" },
} as const;

export type DeletableRecord = keyof typeof DELETABLE;

/**
 * Foreign keys decide whether the row is still in use; the resulting error
 * is explained by middleware/database-errors.ts. Table and column names come
 * only from the fixed list above.
 */
export async function deleteRecord(record: DeletableRecord, id: number) {
  const { table, key } = DELETABLE[record];
  const result = await writeQuery(`DELETE FROM ${table} WHERE ${key} = $1`, [id]);

  if (!result.rowCount) {
    throw new AppError(404, "Record not found.");
  }
}
