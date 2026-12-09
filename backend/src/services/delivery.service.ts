import { getPool } from "../config/database.js";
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

  return result.rows;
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

  return { ...result.rows[0], items: items.rows };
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
  const client = await pool().connect();

  try {
    await client.query("BEGIN");

    const order = await client.query(
      `SELECT order_status
       FROM customer_order
       WHERE order_id = $1
       FOR UPDATE`,
      [input.orderId],
    );

    if (!order.rowCount) {
      throw new AppError(404, "Order not found");
    }

    if (!["confirmed", "in_production", "completed"].includes(order.rows[0].order_status)) {
      throw new AppError(409, "A delivery can only be created for a confirmed order");
    }

    const dresses = await client.query(
      `SELECT dress_id, dress_status
       FROM dress
       WHERE order_id = $1
         AND dress_id = ANY($2::integer[])
       FOR UPDATE`,
      [input.orderId, input.dressIds],
    );

    if (dresses.rowCount !== input.dressIds.length) {
      throw new AppError(400, "One or more dresses do not belong to this order");
    }

    if (dresses.rows.some((dress) => dress.dress_status !== "completed")) {
      throw new AppError(409, "All dresses must be completed before delivery");
    }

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

    const deliveryId = delivery.rows[0].delivery_id;

    for (const dressId of input.dressIds) {
      await client.query(
        `INSERT INTO delivery_item (delivery_id, dress_id, order_id)
         VALUES ($1, $2, $3)`,
        [deliveryId, dressId, input.orderId],
      );
    }

    await client.query("COMMIT");
    return getDelivery(deliveryId);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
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
  const result = await pool().query(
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
       AND delivery_status IN ('pending', 'ready')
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
    throw new AppError(404, "Delivery not found or can no longer be edited");
  }

  return getDelivery(id);
}

export async function updateDeliveryStatus(
  id: number,
  input: {
    status: "ready" | "dispatched" | "delivered" | "failed" | "cancelled";
    dispatchedAt?: string;
    deliveredAt?: string;
    courierName?: string | null;
    trackingNumber?: string | null;
    notes?: string | null;
  },
) {
  const current = await pool().query(
    `SELECT delivery_status, delivery_method
     FROM delivery
     WHERE delivery_id = $1`,
    [id],
  );

  if (!current.rowCount) {
    throw new AppError(404, "Delivery not found");
  }

  const oldStatus = current.rows[0].delivery_status as string;
  const method = current.rows[0].delivery_method as string;

  const transitions: Record<string, string[]> = {
    pending: ["ready", "cancelled"],
    ready: ["dispatched", "delivered", "failed", "cancelled"],
    dispatched: ["delivered", "failed"],
    failed: ["ready", "cancelled"],
  };

  if (!transitions[oldStatus]?.includes(input.status)) {
    throw new AppError(409, `Delivery cannot transition from ${oldStatus} to ${input.status}`);
  }

  if (input.status === "dispatched" && method === "pickup") {
    throw new AppError(409, "Pickup deliveries cannot be dispatched");
  }

  if (input.status === "delivered" && oldStatus !== "dispatched" && method !== "pickup") {
    throw new AppError(409, "Courier deliveries must be dispatched before being marked delivered");
  }

  if (input.status === "dispatched" && (!input.courierName && !input.trackingNumber)) {
    // Existing courier details may already be stored; validate after merging below.
    const details = await pool().query(
      `SELECT courier_name, tracking_number
       FROM delivery
       WHERE delivery_id = $1`,
      [id],
    );

    if (!details.rows[0].courier_name && !details.rows[0].tracking_number) {
      throw new AppError(400, "Courier name or tracking number is required before dispatch");
    }
  }

  const result = await pool().query(
    `UPDATE delivery
     SET delivery_status = $2,
         dispatched_at = CASE
           WHEN $2 = 'dispatched' THEN COALESCE($3::timestamptz, dispatched_at, CURRENT_TIMESTAMP)
           ELSE dispatched_at
         END,
         delivered_at = CASE
           WHEN $2 = 'delivered' THEN COALESCE($4::timestamptz, CURRENT_TIMESTAMP)
           ELSE NULL
         END,
         courier_name = COALESCE($5, courier_name),
         tracking_number = COALESCE($6, tracking_number),
         notes = CASE WHEN $7 THEN $8 ELSE notes END
     WHERE delivery_id = $1
     RETURNING delivery_id`,
    [
      id,
      input.status,
      input.dispatchedAt ?? null,
      input.deliveredAt ?? null,
      input.courierName ?? null,
      input.trackingNumber ?? null,
      input.notes !== undefined,
      input.notes ?? null,
    ],
  );

  if (!result.rowCount) {
    throw new AppError(404, "Delivery not found");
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

  return result.rows[0];
}