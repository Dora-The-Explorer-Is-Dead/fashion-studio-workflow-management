import { getPool, writeQuery } from "../config/database.js";
import { camelRows } from "../utils/rows.js";

export async function listAttendance(filters: {
  employeeId?: number;
  dateFrom?: string;
  dateTo?: string;
  status?: "present" | "absent" | "leave" | "holiday";
}) {
  const pool = getPool();

  const result = await pool.query(
    `SELECT
       attendance_id AS "attendanceId",
       employee_id AS "employeeId",
       attendance_date AS "attendanceDate",
       check_in AS "checkIn",
       check_out AS "checkOut",
       attendance_status AS status,
       notes
     FROM employee_attendance
     WHERE
       ($1::integer IS NULL OR employee_id = $1)
       AND ($2::date IS NULL OR attendance_date >= $2)
       AND ($3::date IS NULL OR attendance_date <= $3)
       AND ($4::text IS NULL OR attendance_status = $4)
     ORDER BY attendance_date DESC, employee_id`,
    [
      filters.employeeId ?? null,
      filters.dateFrom ?? null,
      filters.dateTo ?? null,
      filters.status ?? null,
    ],
  );

  return result.rows;
}

export async function createAttendance(input: {
  employeeId: number;
  attendanceDate?: string;
  status: "present" | "absent" | "leave" | "holiday";
  checkIn?: string | null;
  checkOut?: string | null;
  notes?: string | null;
}) {
  const result = await writeQuery(
    `INSERT INTO employee_attendance (
       employee_id,
       attendance_date,
       attendance_status,
       check_in,
       check_out,
       notes
     )
     VALUES ($1, COALESCE($2::date, CURRENT_DATE), $3, $4, $5, $6)
     RETURNING
       attendance_id AS "attendanceId",
       employee_id AS "employeeId",
       attendance_date AS "attendanceDate",
       check_in AS "checkIn",
       check_out AS "checkOut",
       attendance_status AS status,
       notes`,
    [
      input.employeeId,
      input.attendanceDate ?? null,
      input.status,
      input.checkIn ?? null,
      input.checkOut ?? null,
      input.notes ?? null,
    ],
  );

  return result.rows[0];
}

export async function checkOutAttendance(
  id: number,
  checkOut: string,
) {
  const result = await writeQuery(
    `UPDATE employee_attendance
     SET check_out = $2
     WHERE attendance_id = $1
       AND attendance_status = 'present'
       AND check_out IS NULL
     RETURNING
       attendance_id AS "attendanceId",
       employee_id AS "employeeId",
       attendance_date AS "attendanceDate",
       check_in AS "checkIn",
       check_out AS "checkOut",
       attendance_status AS status,
       notes`,
    [id, checkOut],
  );

  return result.rows[0] ?? null;
}

export async function updateAttendance(
  id: number,
  input: {
    status: string;
    checkIn: string | null;
    checkOut: string | null;
    notes: string | null;
  },
) {
  const result = await writeQuery(
    `UPDATE employee_attendance
     SET attendance_status = $2, check_in = $3, check_out = $4, notes = $5
     WHERE attendance_id = $1
     RETURNING attendance_id AS "attendanceId"`,
    [id, input.status, input.checkIn, input.checkOut, input.notes],
  );

  return result.rows[0] ?? null;
}

export async function getAttendanceSummary(filters: {
  employeeId?: number;
  dateFrom?: string;
  dateTo?: string;
  id?: number;
}) {
  const pool = getPool();

  const result = await pool.query(
    `SELECT *
     FROM v_employee_attendance_summary
     WHERE
       ($1::integer IS NULL OR employee_id = $1)
       AND ($2::date IS NULL OR attendance_date >= $2)
       AND ($3::date IS NULL OR attendance_date <= $3)
       AND ($4::integer IS NULL OR attendance_id = $4)
     ORDER BY attendance_date DESC, employee_id`,
    [
      filters.employeeId ?? null,
      filters.dateFrom ?? null,
      filters.dateTo ?? null,
      filters.id ?? null,
    ],
  );

  return camelRows(result.rows);
}