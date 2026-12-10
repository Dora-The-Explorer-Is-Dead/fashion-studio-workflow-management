import { getPool, writeQuery } from "../config/database.js";
import { AppError } from "../middleware/error-handler.js";
import type {
  CreateOrderInput,
  OrderQuery,
} from "../validators/order.validators.js";

interface OrderRow {
  order_id: number;
  customer_id: number;
  customer_name: string;
  order_date: Date;
  order_status: string;
  required_date: string | null;
  notes: string | null;
  created_at: Date;
  dress_total?: number;
  delivery_total?: number;
  order_total?: number;
  total_paid?: number;
  outstanding_balance?: number;
  payment_status?: string;
}

function formatOrder(row: OrderRow) {
  return {
    orderId: row.order_id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    orderDate: row.order_date,
    orderStatus: row.order_status,
    requiredDate: row.required_date,
    notes: row.notes,
    createdAt: row.created_at,
    // Money is calculated by v_order_payment_summary, never here.
    dressTotal: row.dress_total ?? 0,
    deliveryTotal: row.delivery_total ?? 0,
    orderTotal: row.order_total ?? 0,
    totalPaid: row.total_paid ?? 0,
    outstandingBalance: row.outstanding_balance ?? 0,
    paymentStatus: row.payment_status ?? "no_amount_due",
  };
}

const orderSelect = `
  SELECT
    o.order_id,
    o.customer_id,
    c.full_name AS customer_name,
    o.order_date,
    o.order_status,
    o.required_date,
    o.notes,
    o.created_at,
    ps.dress_total,
    ps.delivery_total,
    ps.order_total,
    ps.total_paid,
    ps.outstanding_balance,
    ps.payment_status
  FROM customer_order o
  JOIN customer c ON c.customer_id = o.customer_id
  JOIN v_order_payment_summary ps ON ps.order_id = o.order_id
`;

export async function listOrders(query: OrderQuery) {
  const result = await getPool().query<OrderRow>(
    `${orderSelect}
     WHERE ($1::integer IS NULL OR o.customer_id = $1)
       AND ($2::text IS NULL OR o.order_status = $2)
     ORDER BY o.order_date DESC, o.order_id DESC
     LIMIT $3 OFFSET $4`,
    [
      query.customerId ?? null,
      query.status ?? null,
      query.limit,
      query.offset,
    ],
  );

  return result.rows.map(formatOrder);
}

export async function getOrderById(id: number) {
  const result = await getPool().query<OrderRow>(
    `${orderSelect} WHERE o.order_id = $1`,
    [id],
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Order not found.");
  }

  const order = formatOrder(result.rows[0]);

  const [dresses, payments] = await Promise.all([
    getPool().query(
      `SELECT
         d.dress_id,
         d.wearer_id,
         w.full_name AS wearer_name,
         d.article_id,
         d.size_chart_size_id,
         d.measurement_id,
         d.dress_name,
         d.sizing_type,
         d.agreed_price,
         d.required_date,
         d.design_notes,
         d.dress_status,
         scs.size_label,
         dm.dress_id IS NOT NULL AS has_garment_measurement
       FROM dress d
       JOIN wearer w ON w.wearer_id = d.wearer_id
       LEFT JOIN size_chart_size scs
         ON scs.size_chart_size_id = d.size_chart_size_id
       LEFT JOIN dress_measurement dm ON dm.dress_id = d.dress_id
       WHERE d.order_id = $1
       ORDER BY d.dress_id`,
      [id],
    ),
    getPool().query(
      `SELECT
         payment_id,
         amount,
         payment_date,
         payment_method,
         transaction_reference,
         notes
       FROM payment
       WHERE order_id = $1
       ORDER BY payment_date DESC, payment_id DESC`,
      [id],
    ),
  ]);

  return {
    ...order,
    dresses: dresses.rows.map((row) => ({
      dressId: row.dress_id,
      wearerId: row.wearer_id,
      wearerName: row.wearer_name,
      articleId: row.article_id,
      sizeChartSizeId: row.size_chart_size_id,
      measurementId: row.measurement_id,
      dressName: row.dress_name,
      sizingType: row.sizing_type,
      agreedPrice: Number(row.agreed_price),
      requiredDate: row.required_date,
      designNotes: row.design_notes,
      dressStatus: row.dress_status,
      sizeLabel: row.size_label,
      hasGarmentMeasurement: row.has_garment_measurement,
    })),
    payments: payments.rows.map((row) => ({
      paymentId: row.payment_id,
      amount: Number(row.amount),
      paymentDate: row.payment_date,
      paymentMethod: row.payment_method,
      transactionReference: row.transaction_reference,
      notes: row.notes,
    })),
  };
}

export async function createOrder(input: CreateOrderInput) {
  const result = await writeQuery<OrderRow>(
    `WITH inserted AS (
       INSERT INTO customer_order (customer_id, required_date, notes)
       VALUES ($1, $2, $3)
       RETURNING *
     )
     SELECT
       i.order_id,
       i.customer_id,
       c.full_name AS customer_name,
       i.order_date,
       i.order_status,
       i.required_date,
       i.notes,
       i.created_at
     FROM inserted i
     JOIN customer c ON c.customer_id = i.customer_id`,
    [
      input.customerId,
      input.requiredDate ?? null,
      input.notes ?? null,
    ],
  );

  if (!result.rows[0]) {
    throw new AppError(400, "Could not create order.");
  }

  return formatOrder(result.rows[0]);
}

/** Snapshots standard sizes and validates every dress inside the database. */
export async function confirmOrder(id: number) {
  await writeQuery("CALL sp_confirm_order($1)", [id]);
  return getOrderById(id);
}

/** Cancels the order with its dresses, stages, assignments and deliveries. */
export async function cancelOrder(id: number, reason: string) {
  await writeQuery("CALL sp_cancel_order($1, $2)", [id, reason]);
  return getOrderById(id);
}

