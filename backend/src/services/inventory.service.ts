import { getPool } from "../config/database.js";

const query = (text: string, values?: unknown[]) =>
  getPool().query(text, values);

import { AppError } from "../middleware/error-handler.js";

type MaterialInput = {
  materialName: string;
  materialCode: string;
  category: string;
  colour?: string | null;
  unitOfMeasure: string;
  reorderLevel?: number;
  description?: string | null;
};

type SupplierInput = {
  supplierName: string;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
};

type InventoryInput = {
  materialId: number;
  supplierId?: number | null;
  dressId?: number | null;
  transactionType: string;
  quantity: number;
  unitCost?: number | null;
  transactionDate?: string;
  referenceNumber?: string | null;
  notes?: string | null;
};

export async function listMaterials(filters: {
  search?: string;
  category?: string;
  isActive?: string;
}) {
  const result = await query(
    `SELECT *
     FROM v_inventory_stock
     WHERE ($1::text IS NULL
       OR material_name ILIKE '%' || $1 || '%'
       OR material_code ILIKE '%' || $1 || '%')
       AND ($2::text IS NULL OR category = $2)
       AND ($3::boolean IS NULL OR is_active = $3)
     ORDER BY material_name`,
    [
      filters.search ?? null,
      filters.category ?? null,
      filters.isActive == null ? null : filters.isActive === "true",
    ],
  );

  return result.rows;
}

export async function getMaterial(id: number) {
  const result = await query(
    `SELECT *
     FROM v_inventory_stock
     WHERE material_id = $1`,
    [id],
  );

  if (!result.rowCount) {
    throw new AppError(404, "Material not found");
  }

  return result.rows[0];
}

export async function createMaterial(input: MaterialInput) {
  const result = await query(
    `INSERT INTO material (
       material_name, material_code, category, colour,
       unit_of_measure, reorder_level, description
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      input.materialName,
      input.materialCode,
      input.category,
      input.colour ?? null,
      input.unitOfMeasure,
      input.reorderLevel ?? 0,
      input.description ?? null,
    ],
  );

  return result.rows[0];
}

export async function updateMaterial(
  id: number,
  input: Partial<MaterialInput> & { isActive?: boolean },
) {
  const result = await query(
    `UPDATE material
     SET material_name = COALESCE($2, material_name),
         category = COALESCE($3, category),
         colour = CASE WHEN $4 THEN $5 ELSE colour END,
         unit_of_measure = COALESCE($6, unit_of_measure),
         reorder_level = COALESCE($7, reorder_level),
         description = CASE WHEN $8 THEN $9 ELSE description END,
         is_active = COALESCE($10, is_active)
     WHERE material_id = $1
     RETURNING *`,
    [
      id,
      input.materialName ?? null,
      input.category ?? null,
      input.colour !== undefined,
      input.colour ?? null,
      input.unitOfMeasure ?? null,
      input.reorderLevel ?? null,
      input.description !== undefined,
      input.description ?? null,
      input.isActive ?? null,
    ],
  );

  if (!result.rowCount) {
    throw new AppError(404, "Material not found");
  }

  return result.rows[0];
}

export async function listSuppliers(filters: {
  search?: string;
  isActive?: string;
}) {
  const result = await query(
    `SELECT *
     FROM supplier
     WHERE ($1::text IS NULL
       OR supplier_name ILIKE '%' || $1 || '%'
       OR contact_person ILIKE '%' || $1 || '%')
       AND ($2::boolean IS NULL OR is_active = $2)
     ORDER BY supplier_name`,
    [
      filters.search ?? null,
      filters.isActive == null ? null : filters.isActive === "true",
    ],
  );

  return result.rows;
}

export async function getSupplier(id: number) {
  const result = await query(
    `SELECT *
     FROM supplier
     WHERE supplier_id = $1`,
    [id],
  );

  if (!result.rowCount) {
    throw new AppError(404, "Supplier not found");
  }

  return result.rows[0];
}

export async function createSupplier(input: SupplierInput) {
  const result = await query(
    `INSERT INTO supplier (
       supplier_name, contact_person, phone, email, address, notes
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      input.supplierName,
      input.contactPerson ?? null,
      input.phone ?? null,
      input.email ?? null,
      input.address ?? null,
      input.notes ?? null,
    ],
  );

  return result.rows[0];
}

export async function updateSupplier(
  id: number,
  input: Partial<SupplierInput> & { isActive?: boolean },
) {
  const result = await query(
    `UPDATE supplier
     SET supplier_name = COALESCE($2, supplier_name),
         contact_person = CASE WHEN $3 THEN $4 ELSE contact_person END,
         phone = CASE WHEN $5 THEN $6 ELSE phone END,
         email = CASE WHEN $7 THEN $8 ELSE email END,
         address = CASE WHEN $9 THEN $10 ELSE address END,
         notes = CASE WHEN $11 THEN $12 ELSE notes END,
         is_active = COALESCE($13, is_active)
     WHERE supplier_id = $1
     RETURNING *`,
    [
      id,
      input.supplierName ?? null,
      input.contactPerson !== undefined,
      input.contactPerson ?? null,
      input.phone !== undefined,
      input.phone ?? null,
      input.email !== undefined,
      input.email ?? null,
      input.address !== undefined,
      input.address ?? null,
      input.notes !== undefined,
      input.notes ?? null,
      input.isActive ?? null,
    ],
  );

  if (!result.rowCount) {
    throw new AppError(404, "Supplier not found");
  }

  return result.rows[0];
}

export async function listInventoryTransactions(filters: {
  materialId?: number;
  transactionType?: string;
  dressId?: number;
  from?: string;
  to?: string;
  limit: number;
  offset: number;
}) {
  const result = await query(
    `SELECT
       it.*,
       m.material_name,
       m.material_code,
       m.unit_of_measure,
       s.supplier_name,
       d.dress_name
     FROM inventory_transaction it
     JOIN material m ON m.material_id = it.material_id
     LEFT JOIN supplier s ON s.supplier_id = it.supplier_id
     LEFT JOIN dress d ON d.dress_id = it.dress_id
     WHERE ($1::integer IS NULL OR it.material_id = $1)
       AND ($2::text IS NULL OR it.transaction_type = $2)
       AND ($3::integer IS NULL OR it.dress_id = $3)
       AND ($4::date IS NULL OR it.transaction_date::date >= $4)
       AND ($5::date IS NULL OR it.transaction_date::date <= $5)
     ORDER BY it.transaction_date DESC, it.transaction_id DESC
     LIMIT $6 OFFSET $7`,
    [
      filters.materialId ?? null,
      filters.transactionType ?? null,
      filters.dressId ?? null,
      filters.from ?? null,
      filters.to ?? null,
      filters.limit,
      filters.offset,
    ],
  );

  return result.rows;
}

export async function createInventoryTransaction(input: InventoryInput) {
  const result = await query(
    `INSERT INTO inventory_transaction (
       material_id, supplier_id, dress_id, transaction_type,
       quantity, unit_cost, transaction_date, reference_number, notes
     )
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7::timestamptz, CURRENT_TIMESTAMP), $8, $9)
     RETURNING *`,
    [
      input.materialId,
      input.supplierId ?? null,
      input.dressId ?? null,
      input.transactionType,
      input.quantity,
      input.unitCost ?? null,
      input.transactionDate ?? null,
      input.referenceNumber ?? null,
      input.notes ?? null,
    ],
  );

  return result.rows[0];
}

export async function getLowStockMaterials() {
  const result = await query(
    `SELECT *
     FROM v_inventory_stock
     WHERE is_active = TRUE
       AND stock_status IN ('low_stock', 'out_of_stock', 'negative_stock')
     ORDER BY
       CASE stock_status
         WHEN 'negative_stock' THEN 1
         WHEN 'out_of_stock' THEN 2
         ELSE 3
       END,
       material_name`,
  );

  return result.rows;
}