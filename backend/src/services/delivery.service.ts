import { getPool, withTransaction, writeQuery } from "../config/database.js";
import { camelRow, camelRows } from "../utils/rows.js";
import { AppError } from "../middleware/error-handler.js";

const pool = () => getPool();

export async function listDeliveries(filters: {
  orderId?: number;
  status?: string;
  method?: string;
  health?: string;
  from?: string;
  to?: string;
  limit: number;
  offset: number;
}) {
  const result = await pool().query(
    `SELECT *
     FROM v_delivery_summary
     WHERE ($1::integer IS NULL OR order_id = $1)
       AND ($2::text IS NULL OR delivery_status = $2)
       AND ($3::text IS NULL OR delivery_method = $3)
       AND ($4::text IS NULL OR delivery_health = $4)
       AND ($5::date IS NULL OR scheduled_date >= $5)
       AND ($6::date IS NULL OR scheduled_date <= $6)
     ORDER BY scheduled_date NULLS LAST, delivery_id DESC
     LIMIT $7 OFFSET $8`,
    [
      filters.orderId ?? null,
      filters.status ?? null,
      filters.method ?? null,
      filters.health ?? null,
      filters.from ?? null,
      filters.to ?? null,
      filters.limit,
      filters.offset,
    ],
  );

  return camelRows(result.rows);
}

export async function getDelivery(id: number) {
  const result = await pool().query(
    `SELECT *
     FROM v_delivery_summary
     WHERE delivery_id = $1`,
    [id],
  );

  if (!result.rowCount) {
    throw new AppError(404, "Delivery not found");
  }

  const items = await pool().query(
    `SELECT
       di.dress_id,
       d.dress_name,
       d.dress_status,
       d.agreed_price
     FROM delivery_item di
     JOIN dress d ON d.dress_id = di.dress_id
     WHERE di.delivery_id = $1
     ORDER BY di.dress_id`,
    [id],
  );

  return { ...camelRow(result.rows[0]), items: camelRows(items.rows) };
}

export async function createDelivery(input: {
  orderId: number;
  deliveryMethod: "pickup" | "domestic" | "international";
  recipientName: string;
  recipientPhone?: string | null;
  deliveryAddress?: string | null;
  courierName?: string | null;
  trackingNumber?: string | null;
  deliveryCharge: number;
  courierCost?: number | null;
  scheduledDate?: string | null;
  dressIds: number[];
  notes?: string | null;
}) {
  // trg_validate_delivery and trg_validate_delivery_item decide whether the
  // order and each dress may be scheduled; one refusal rolls everything back.
  const deliveryId = await withTransaction(async (client) => {
    const delivery = await client.query(
      `INSERT INTO delivery (
         order_id, delivery_method, recipient_name, recipient_phone,
         delivery_address, courier_name, tracking_number,
         delivery_charge, courier_cost, scheduled_date, notes
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING delivery_id`,
      [
        input.orderId,
        input.deliveryMethod,
        input.recipientName,
        input.recipientPhone ?? null,
        input.deliveryAddress ?? null,
        input.courierName ?? null,
        input.trackingNumber ?? null,
        input.deliveryCharge,
        input.courierCost ?? null,
        input.scheduledDate ?? null,
        input.notes ?? null,
      ],
    );

    const id: number = delivery.rows[0].delivery_id;

    await client.query(
      `INSERT INTO delivery_item (delivery_id, dress_id, order_id)
       SELECT $1, dress_id, $3
       FROM UNNEST($2::integer[]) AS dress_id`,
      [id, input.dressIds, input.orderId],
    );

    return id;
  });

  return getDelivery(deliveryId);
}

export async function updateDelivery(
  id: number,
  input: {
    recipientName?: string;
    recipientPhone?: string | null;
    deliveryAddress?: string | null;
    courierName?: string | null;
    trackingNumber?: string | null;
    deliveryCharge?: number;
    courierCost?: number | null;
    scheduledDate?: string | null;
    notes?: string | null;
  },
) {
  const result = await writeQuery(
    `UPDATE delivery
     SET recipient_name = COALESCE($2, recipient_name),
         recipient_phone = CASE WHEN $3 THEN $4 ELSE recipient_phone END,
         delivery_address = CASE WHEN $5 THEN $6 ELSE delivery_address END,
         courier_name = CASE WHEN $7 THEN $8 ELSE courier_name END,
         tracking_number = CASE WHEN $9 THEN $10 ELSE tracking_number END,
         delivery_charge = COALESCE($11, delivery_charge),
         courier_cost = CASE WHEN $12 THEN $13 ELSE courier_cost END,
         scheduled_date = CASE WHEN $14 THEN $15::date ELSE scheduled_date END,
         notes = CASE WHEN $16 THEN $17 ELSE notes END
     WHERE delivery_id = $1
     RETURNING delivery_id`,
    [
      id,
      input.recipientName ?? null,
      input.recipientPhone !== undefined,
      input.recipientPhone ?? null,
      input.deliveryAddress !== undefined,
      input.deliveryAddress ?? null,
      input.courierName !== undefined,
      input.courierName ?? null,
      input.trackingNumber !== undefined,
      input.trackingNumber ?? null,
      input.deliveryCharge ?? null,
      input.courierCost !== undefined,
      input.courierCost ?? null,
      input.scheduledDate !== undefined,
      input.scheduledDate ?? null,
      input.notes !== undefined,
      input.notes ?? null,
    ],
  );

  if (!result.rowCount) {
    throw new AppError(404, "Delivery not found");
  }

  return getDelivery(id);
}

/**
 * trg_validate_delivery owns the status rules, checks the dresses are
 * completed and stamps dispatched_at / delivered_at.
 */
export async function updateDeliveryStatus(
  id: number,
  input: {
    status: "ready" | "dispatched" | "delivered" | "failed" | "cancelled";
    courierName?: string | null;
    trackingNumber?: string | null;
    deliveryAddress?: string | null;
    courierCost?: number | null;
    notes?: string | null;
  },
) {
  const result = await writeQuery(
    `UPDATE delivery
     SET delivery_status = $2,
         courier_name = COALESCE($3, courier_name),
         tracking_number = COALESCE($4, tracking_number),
         delivery_address = COALESCE($5, delivery_address),
         courier_cost = COALESCE($6, courier_cost),
         notes = COALESCE($7, notes)
     WHERE delivery_id = $1
     RETURNING delivery_id`,
    [
      id,
      input.status,
      input.courierName ?? null,
      input.trackingNumber ?? null,
      input.deliveryAddress ?? null,
      input.courierCost ?? null,
      input.notes ?? null,
    ],
  );

  if (!result.rowCount) {
    throw new AppError(404, "Delivery not found");
  }

  return getDelivery(id);
}

/** Allowed only while the delivery is pending (trg_validate_delivery_item). */
export async function removeDeliveryItem(id: number, dressId: number) {
  const result = await writeQuery(
    "DELETE FROM delivery_item WHERE delivery_id = $1 AND dress_id = $2",
    [id, dressId],
  );

  if (!result.rowCount) {
    throw new AppError(404, "This dress is not in the delivery");
  }

  return getDelivery(id);
}

export async function getDeliverySummary() {
  const result = await pool().query(
    `SELECT
       COUNT(*) AS total_deliveries,
       COUNT(*) FILTER (WHERE delivery_status = 'pending') AS pending,
       COUNT(*) FILTER (WHERE delivery_status = 'ready') AS ready,
       COUNT(*) FILTER (WHERE delivery_status = 'dispatched') AS dispatched,
       COUNT(*) FILTER (WHERE delivery_status = 'delivered') AS delivered,
       COUNT(*) FILTER (WHERE delivery_status = 'failed') AS failed,
       COUNT(*) FILTER (WHERE delivery_status = 'cancelled') AS cancelled,
       COUNT(*) FILTER (WHERE days_overdue > 0) AS overdue
     FROM v_delivery_summary`,
  );

  return camelRow(result.rows[0]);
}