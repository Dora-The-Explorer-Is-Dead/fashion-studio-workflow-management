import { getPool } from "../config/database.js";

export async function listEmployees(filters: {
  search?: string;
  isActive?: "true" | "false";
  compensationType?: "wage" | "piece_rate";
}) {
  const pool = getPool();

  const result = await pool.query(
    `SELECT
       employee_id AS "employeeId",
       full_name AS "fullName",
       phone,
       address,
       job_title AS "jobTitle",
       compensation_type AS "compensationType",
       hire_date AS "hireDate",
       is_active AS "isActive",
       notes,
       created_at AS "createdAt"
     FROM employee
     WHERE
       ($1::text IS NULL OR
         full_name ILIKE '%' || $1 || '%' OR
         job_title ILIKE '%' || $1 || '%')
       AND ($2::boolean IS NULL OR is_active = $2)
       AND ($3::text IS NULL OR compensation_type = $3)
     ORDER BY full_name`,
    [
      filters.search ?? null,
      filters.isActive === undefined ? null : filters.isActive === "true",
      filters.compensationType ?? null,
    ],
  );

  return result.rows;
}

export async function getEmployeeById(id: number) {
  const pool = getPool();

  const result = await pool.query(
    `SELECT
       employee_id AS "employeeId",
       full_name AS "fullName",
       phone,
       address,
       job_title AS "jobTitle",
       compensation_type AS "compensationType",
       hire_date AS "hireDate",
       is_active AS "isActive",
       notes,
       created_at AS "createdAt"
     FROM employee
     WHERE employee_id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function createEmployee(input: {
  fullName: string;
  phone?: string | null;
  address?: string | null;
  jobTitle: string;
  compensationType: "wage" | "piece_rate";
  hireDate?: string;
  notes?: string | null;
  weeklyWage?: number;
  overtimeHourlyRate?: number;
}) {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const employeeResult = await client.query(
      `INSERT INTO employee (
         full_name, phone, address, job_title,
         compensation_type, hire_date, notes
       )
       VALUES ($1, $2, $3, $4, $5, COALESCE($6::date, CURRENT_DATE), $7)
       RETURNING employee_id`,
      [
        input.fullName,
        input.phone ?? null,
        input.address ?? null,
        input.jobTitle,
        input.compensationType,
        input.hireDate ?? null,
        input.notes ?? null,
      ],
    );

    const employeeId = employeeResult.rows[0].employee_id;

    if (input.compensationType === "wage") {
      await client.query(
        `INSERT INTO employee_compensation (
           employee_id, weekly_wage, overtime_hourly_rate,
           effective_from
         )
         VALUES ($1, $2, $3, COALESCE($4::date, CURRENT_DATE))`,
        [
          employeeId,
          input.weeklyWage,
          input.overtimeHourlyRate ?? 0,
          input.hireDate ?? null,
        ],
      );
    }

    await client.query("COMMIT");
    return getEmployeeById(employeeId);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function updateEmployee(
  id: number,
  input: {
    fullName?: string;
    phone?: string | null;
    address?: string | null;
    jobTitle?: string;
    isActive?: boolean;
    notes?: string | null;
  },
) {
  const pool = getPool();

  const result = await pool.query(
    `UPDATE employee
     SET
       full_name = COALESCE($2, full_name),
       phone = CASE WHEN $3::boolean THEN $4 ELSE phone END,
       address = CASE WHEN $5::boolean THEN $6 ELSE address END,
       job_title = COALESCE($7, job_title),
       is_active = COALESCE($8, is_active),
       notes = CASE WHEN $9::boolean THEN $10 ELSE notes END
     WHERE employee_id = $1
     RETURNING employee_id`,
    [
      id,
      input.fullName ?? null,
      Object.prototype.hasOwnProperty.call(input, "phone"),
      input.phone ?? null,
      Object.prototype.hasOwnProperty.call(input, "address"),
      input.address ?? null,
      input.jobTitle ?? null,
      input.isActive ?? null,
      Object.prototype.hasOwnProperty.call(input, "notes"),
      input.notes ?? null,
    ],
  );

  if (result.rowCount === 0) return null;
  return getEmployeeById(id);
}

export async function listCompensation(employeeId: number) {
  const pool = getPool();

  const result = await pool.query(
    `SELECT
       compensation_id AS "compensationId",
       employee_id AS "employeeId",
       weekly_wage AS "weeklyWage",
       overtime_hourly_rate AS "overtimeHourlyRate",
       effective_from AS "effectiveFrom",
       effective_to AS "effectiveTo",
       notes
     FROM employee_compensation
     WHERE employee_id = $1
     ORDER BY effective_from DESC`,
    [employeeId],
  );

  return result.rows;
}

export async function addCompensation(
  employeeId: number,
  input: {
    weeklyWage: number;
    overtimeHourlyRate: number;
    effectiveFrom: string;
    notes?: string | null;
  },
) {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const employeeResult = await client.query(
      `SELECT employee_id, compensation_type
       FROM employee
       WHERE employee_id = $1
       FOR UPDATE`,
      [employeeId],
    );

    if (employeeResult.rowCount === 0) {
      throw new Error("Employee not found.");
    }

    if (employeeResult.rows[0].compensation_type !== "wage") {
      throw new Error("Compensation records of this type are only used for wage-based employees.");
    }

    const currentResult = await client.query(
      `SELECT compensation_id, effective_from
       FROM employee_compensation
       WHERE employee_id = $1
         AND effective_to IS NULL
       FOR UPDATE`,
      [employeeId],
    );

    if ((currentResult.rowCount ?? 0) > 0) {
      const current = currentResult.rows[0];

      const closeResult = await client.query(
        `UPDATE employee_compensation
         SET effective_to = ($2::date - INTERVAL '1 day')::date
         WHERE compensation_id = $1
           AND effective_from < $2::date`,
        [current.compensation_id, input.effectiveFrom],
      );

      if (closeResult.rowCount === 0) {
        throw new Error("The new effective date must be after the current compensation start date.");
      }
    }

    const result = await client.query(
      `INSERT INTO employee_compensation (
         employee_id, weekly_wage, overtime_hourly_rate,
         effective_from, notes
       )
       VALUES ($1, $2, $3, $4, $5)
       RETURNING
         compensation_id AS "compensationId",
         employee_id AS "employeeId",
         weekly_wage AS "weeklyWage",
         overtime_hourly_rate AS "overtimeHourlyRate",
         effective_from AS "effectiveFrom",
         effective_to AS "effectiveTo",
         notes`,
      [
        employeeId,
        input.weeklyWage,
        input.overtimeHourlyRate,
        input.effectiveFrom,
        input.notes ?? null,
      ],
    );

    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}