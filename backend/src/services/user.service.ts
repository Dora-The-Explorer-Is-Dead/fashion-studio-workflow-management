import bcrypt from "bcrypt";
import { getPool, writeQuery } from "../config/database.js";
import { AppError } from "../middleware/error-handler.js";
import { camelRow, camelRows } from "../utils/rows.js";
import type {
  AuditQuery,
  CreateUserInput,
  UpdateUserInput,
} from "../validators/user.validators.js";

// password_hash is never selected.
const COLUMNS = `
  user_id, employee_id, full_name, email, role,
  is_active, last_login_at, created_at
`;

export async function listUsers() {
  const result = await getPool().query(
    `SELECT ${COLUMNS} FROM app_user ORDER BY full_name`,
  );
  return camelRows(result.rows);
}

export async function getUser(id: number) {
  const result = await getPool().query(
    `SELECT ${COLUMNS} FROM app_user WHERE user_id = $1`,
    [id],
  );

  if (!result.rows[0]) throw new AppError(404, "User not found.");
  return camelRow(result.rows[0]);
}

export async function createUser(input: CreateUserInput) {
  const result = await writeQuery(
    `INSERT INTO app_user (
       full_name, email, role, employee_id, is_active, password_hash
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${COLUMNS}`,
    [
      input.fullName,
      input.email,
      input.role,
      input.employeeId ?? null,
      input.isActive,
      await bcrypt.hash(input.password, 12),
    ],
  );
  return camelRow(result.rows[0]);
}

export async function updateUser(
  id: number,
  input: UpdateUserInput,
  currentUserId: number,
) {
  if (id === currentUserId && (!input.isActive || input.role !== "admin")) {
    throw new AppError(409, "You cannot remove your own administrator access.");
  }

  const result = await writeQuery(
    `UPDATE app_user
     SET full_name = $2,
         email = $3,
         role = $4,
         employee_id = $5,
         is_active = $6,
         password_hash = COALESCE($7, password_hash)
     WHERE user_id = $1
     RETURNING ${COLUMNS}`,
    [
      id,
      input.fullName,
      input.email,
      input.role,
      input.employeeId ?? null,
      input.isActive,
      input.password ? await bcrypt.hash(input.password, 12) : null,
    ],
  );

  if (!result.rows[0]) throw new AppError(404, "User not found.");
  return camelRow(result.rows[0]);
}

/** Rows written by the trg_audit_* triggers. */
export async function listAuditLog(query: AuditQuery) {
  const result = await getPool().query(
    `SELECT a.*, u.full_name AS user_name
     FROM audit_log a
     LEFT JOIN app_user u ON u.user_id = a.user_id
     WHERE ($1::text IS NULL OR a.table_name = $1)
       AND ($2::text IS NULL OR a.action = $2)
     ORDER BY a.audit_id DESC
     LIMIT $3 OFFSET $4`,
    [query.tableName ?? null, query.action ?? null, query.limit, query.offset],
  );
  return camelRows(result.rows);
}
