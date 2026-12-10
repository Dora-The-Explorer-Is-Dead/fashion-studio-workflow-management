import { getPool, writeQuery } from "../config/database.js";
import { AppError } from "../middleware/error-handler.js";

import type {
  CustomerQuery,
  CreateCustomerInput,
  UpdateCustomerInput,
} from "../validators/customer.validators.js";

interface CustomerRow {
  customer_id: number;
  full_name: string;
  phone: string;
  email: string | null;
  address: string | null;
  order_count?: number;
}

function formatCustomer(row: CustomerRow) {
  return {
    customerId: row.customer_id,
    fullName: row.full_name,
    phone: row.phone,
    email: row.email,
    address: row.address,
    orderCount: row.order_count ?? 0,
  };
}

export async function listCustomers(query: CustomerQuery) {
  const search = query.q?.trim();

  const result = await getPool().query<CustomerRow>(
    `SELECT
       customer_id, full_name, phone, email, address,
       (SELECT COUNT(*) FROM customer_order o
        WHERE o.customer_id = customer.customer_id) AS order_count
     FROM customer
     WHERE (
       $1::text IS NULL
       OR full_name ILIKE '%' || $1 || '%'
       OR phone ILIKE '%' || $1 || '%'
       OR email ILIKE '%' || $1 || '%'
     )
     ORDER BY customer_id DESC
     LIMIT $2 OFFSET $3`,
    [search || null, query.limit, query.offset],
  );

  return result.rows.map(formatCustomer);
}

export async function getCustomerById(customerId: number) {
  const result = await getPool().query<CustomerRow>(
    `SELECT customer_id, full_name, phone, email, address
     FROM customer
     WHERE customer_id = $1`,
    [customerId],
  );

  const customer = result.rows[0];

  if (!customer) {
    throw new AppError(404, "Customer not found.");
  }

  return formatCustomer(customer);
}

export async function createCustomer(input: CreateCustomerInput) {
  const result = await writeQuery<CustomerRow>(
    `INSERT INTO customer (
       full_name,
       phone,
       email,
       address
     )
     VALUES ($1, $2, $3, $4)
     RETURNING customer_id, full_name, phone, email, address`,
    [
      input.fullName,
      input.phone,
      input.email || null,
      input.address ?? null,
    ],
  );

  return formatCustomer(result.rows[0]);
}

export async function updateCustomer(
  customerId: number,
  input: UpdateCustomerInput,
) {
  const columnMap = {
    fullName: "full_name",
    phone: "phone",
    email: "email",
    address: "address",
  } as const;

  const entries = Object.entries(input) as [
    keyof typeof columnMap,
    string | null,
  ][];

  const values: unknown[] = [];
  const assignments = entries.map(([key, value]) => {
    values.push(value === "" ? null : value);
    return `${columnMap[key]} = $${values.length}`;
  });

  values.push(customerId);

  const result = await writeQuery<CustomerRow>(
    `UPDATE customer
     SET ${assignments.join(", ")}
     WHERE customer_id = $${values.length}
     RETURNING customer_id, full_name, phone, email, address`,
    values,
  );

  const customer = result.rows[0];

  if (!customer) {
    throw new AppError(404, "Customer not found.");
  }

  return formatCustomer(customer);
}