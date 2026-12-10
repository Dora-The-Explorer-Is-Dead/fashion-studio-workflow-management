import { getPool, writeQuery } from "../config/database.js";
import type {
  CreatePaymentInput,
  PaymentQuery,
} from "../validators/order.validators.js";

interface PaymentRow {
  payment_id: number;
  order_id: number;
  amount: string;
  payment_date: Date;
  payment_method: string;
  transaction_reference: string | null;
  notes: string | null;
}

function formatPayment(row: PaymentRow) {
  return {
    paymentId: row.payment_id,
    orderId: row.order_id,
    amount: Number(row.amount),
    paymentDate: row.payment_date,
    paymentMethod: row.payment_method,
    transactionReference: row.transaction_reference,
    notes: row.notes,
  };
}

export async function listPayments(query: PaymentQuery) {
  const result = await getPool().query<PaymentRow>(
    `SELECT
       payment_id,
       order_id,
       amount,
       payment_date,
       payment_method,
       transaction_reference,
       notes
     FROM payment
     WHERE ($1::integer IS NULL OR order_id = $1)
     ORDER BY payment_date DESC, payment_id DESC
     LIMIT $2 OFFSET $3`,
    [query.orderId ?? null, query.limit, query.offset],
  );

  return result.rows.map(formatPayment);
}

export async function createPayment(input: CreatePaymentInput) {
  const result = await writeQuery<PaymentRow>(
    `INSERT INTO payment (
       order_id,
       amount,
       payment_method,
       transaction_reference,
       notes
     )
     VALUES ($1, $2, $3, $4, $5)
     RETURNING
       payment_id,
       order_id,
       amount,
       payment_date,
       payment_method,
       transaction_reference,
       notes`,
    [
      input.orderId,
      input.amount,
      input.paymentMethod,
      input.transactionReference ?? null,
      input.notes ?? null,
    ],
  );

  return formatPayment(result.rows[0]);
}