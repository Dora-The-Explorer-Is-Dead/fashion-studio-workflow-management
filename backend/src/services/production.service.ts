import { getPool, withTransaction, writeQuery } from "../config/database.js";
import { AppError } from "../middleware/error-handler.js";
import { camelRow, camelRows } from "../utils/rows.js";

export interface ProductionStageInput {
  stageName: string;
  description?: string | null;
  displayOrder: number;
  expectedDurationHours?: number | null;
  isActive?: boolean;
}

export interface ProductionStageUpdate {
  stageName?: string;
  description?: string | null;
  displayOrder?: number;
  expectedDurationHours?: number | null;
  isActive?: boolean;
}

export interface ScheduledStageInput {
  stageId: number;
  scheduledStart?: string | null;
  dueAt?: string | null;
  notes?: string | null;
}

export async function listProductionStages() {
  const pool = getPool();

  const result = await pool.query(
    `SELECT
       stage_id AS "stageId",
       stage_name AS "stageName",
       description,
       display_order AS "displayOrder",
       expected_duration_hours AS "expectedDurationHours",
       is_active AS "isActive"
     FROM production_stage
     ORDER BY display_order, stage_id`,
  );

  return result.rows;
}

export async function createProductionStage(input: ProductionStageInput) {
  const result = await writeQuery(
    `INSERT INTO production_stage (
       stage_name,
       description,
       display_order,
       expected_duration_hours,
       is_active
     )
     VALUES ($1, $2, $3, $4, $5)
     RETURNING
       stage_id AS "stageId",
       stage_name AS "stageName",
       description,
       display_order AS "displayOrder",
       expected_duration_hours AS "expectedDurationHours",
       is_active AS "isActive"`,
    [
      input.stageName,
      input.description ?? null,
      input.displayOrder,
      input.expectedDurationHours ?? null,
      input.isActive ?? true,
    ],
  );

  return result.rows[0];
}

export async function updateProductionStage(
  id: number,
  input: ProductionStageUpdate,
) {
  const result = await writeQuery(
    `UPDATE production_stage
     SET
       stage_name = COALESCE($2, stage_name),
       description = CASE
         WHEN $3::boolean THEN $4
         ELSE description
       END,
       display_order = COALESCE($5, display_order),
       expected_duration_hours = CASE
         WHEN $6::boolean THEN $7
         ELSE expected_duration_hours
       END,
       is_active = COALESCE($8, is_active)
     WHERE stage_id = $1
     RETURNING
       stage_id AS "stageId",
       stage_name AS "stageName",
       description,
       display_order AS "displayOrder",
       expected_duration_hours AS "expectedDurationHours",
       is_active AS "isActive"`,
    [
      id,
      input.stageName ?? null,
      Object.prototype.hasOwnProperty.call(input, "description"),
      input.description ?? null,
      input.displayOrder ?? null,
      Object.prototype.hasOwnProperty.call(input, "expectedDurationHours"),
      input.expectedDurationHours ?? null,
      input.isActive ?? null,
    ],
  );

  return result.rows[0] ?? null;
}

/** Progress, delays and health are all calculated by v_production_progress. */
export async function getProductionBoard() {
  const result = await getPool().query(
    `SELECT p.*, o.order_status
     FROM v_production_progress p
     JOIN customer_order o ON o.order_id = p.order_id
     WHERE o.order_status IN ('confirmed', 'in_production', 'completed')
       AND p.dress_status <> 'cancelled'
     ORDER BY
       p.dress_status = 'completed',
       p.required_date NULLS LAST,
       p.dress_id`,
  );

  return camelRows(result.rows);
}

export async function getDressProduction(dressId: number) {
  const pool = getPool();

  const dress = await pool.query(
    `SELECT p.*, o.order_status
     FROM v_production_progress p
     JOIN customer_order o ON o.order_id = p.order_id
     WHERE p.dress_id = $1`,
    [dressId],
  );

  if (!dress.rows[0]) return null;

  const [stages, material, labour] = await Promise.all([
    pool.query(
      `SELECT
         dps.*,
         ps.stage_name,
         ps.display_order,
         (SELECT STRING_AGG(e.full_name, ', ' ORDER BY e.full_name)
          FROM production_assignment pa
          JOIN employee e ON e.employee_id = pa.employee_id
          WHERE pa.dress_stage_id = dps.dress_stage_id
            AND pa.assignment_status <> 'cancelled') AS assignee_names,
         EXISTS (
           SELECT 1
           FROM dress_production_stage failed
           WHERE failed.dress_id = dps.dress_id
             AND failed.stage_id = dps.stage_id
             AND failed.stage_status = 'failed'
             AND failed.dress_stage_id < dps.dress_stage_id
         ) AS is_retry
       FROM dress_production_stage dps
       JOIN production_stage ps ON ps.stage_id = dps.stage_id
       WHERE dps.dress_id = $1
       ORDER BY ps.display_order, dps.dress_stage_id`,
      [dressId],
    ),
    pool.query("SELECT * FROM v_dress_material_cost WHERE dress_id = $1", [dressId]),
    pool.query("SELECT * FROM v_dress_labour_cost WHERE dress_id = $1", [dressId]),
  ]);

  return {
    ...camelRow(dress.rows[0]),
    stages: camelRows(stages.rows),
    materialCost: camelRow(material.rows[0]),
    labourCost: camelRow(labour.rows[0]),
  };
}

/** trg_validate_production_stage decides whether each stage may be added. */
export async function scheduleDressStages(
  dressId: number,
  stages: ScheduledStageInput[],
) {
  return withTransaction(async (client) => {
    const inserted = [];

    for (const stage of stages) {
      const result = await client.query(
        `INSERT INTO dress_production_stage (
           dress_id, stage_id, scheduled_start, due_at, notes
         )
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
          dressId,
          stage.stageId,
          stage.scheduledStart ?? null,
          stage.dueAt ?? null,
          stage.notes ?? null,
        ],
      );

      inserted.push(camelRow(result.rows[0]));
    }

    return inserted;
  });
}

export async function startDressProduction(dressId: number) {
  await writeQuery("CALL sp_start_production($1)", [dressId]);
  return getDressProduction(dressId);
}

/** One stage of one dress, with its assignments. */
export async function getDressStage(dressStageId: number) {
  const pool = getPool();

  const stage = await pool.query(
    `SELECT
       dps.*,
       ps.stage_name,
       d.dress_name,
       d.dress_status,
       d.order_id,
       -- The failed attempt this stage will resolve when it is completed.
       (SELECT MAX(failed.dress_stage_id)
        FROM dress_production_stage failed
        WHERE failed.dress_id = dps.dress_id
          AND failed.stage_id = dps.stage_id
          AND failed.stage_status = 'failed'
          AND failed.resolved_by_stage_id IS NULL
          AND failed.dress_stage_id < dps.dress_stage_id
       ) AS resolves_stage_id,
       -- Set when a later attempt at the same stage is already scheduled.
       (SELECT MAX(retry.dress_stage_id)
        FROM dress_production_stage retry
        WHERE retry.dress_id = dps.dress_id
          AND retry.stage_id = dps.stage_id
          AND retry.dress_stage_id > dps.dress_stage_id
          AND retry.stage_status <> 'cancelled'
       ) AS retry_stage_id
     FROM dress_production_stage dps
     JOIN production_stage ps ON ps.stage_id = dps.stage_id
     JOIN dress d ON d.dress_id = dps.dress_id
     WHERE dps.dress_stage_id = $1`,
    [dressStageId],
  );

  if (!stage.rows[0]) {
    throw new AppError(404, "Scheduled production stage not found.");
  }

  return {
    ...camelRow(stage.rows[0]),
    assignments: await listAssignments({ dressStageId }),
  };
}

/** Starting, failing and cancelling are guarded by the stage trigger. */
export async function updateProductionStageStatus(
  dressStageId: number,
  status: "in_progress" | "failed" | "cancelled",
  notes?: string | null,
) {
  const result = await writeQuery(
    `UPDATE dress_production_stage
     SET stage_status = $2, notes = COALESCE($3, notes)
     WHERE dress_stage_id = $1`,
    [dressStageId, status, notes || null],
  );

  if (!result.rowCount) {
    throw new AppError(404, "Scheduled production stage not found.");
  }

  return getDressStage(dressStageId);
}

/**
 * The procedure completes the stage, resolves the failed attempt it retries,
 * and completes the dress and the order when nothing is left to do.
 */
export async function completeProductionStage(
  dressStageId: number,
  resolvesStageId?: number | null,
) {
  await writeQuery("CALL sp_complete_production_stage($1, $2)", [
    dressStageId,
    resolvesStageId ?? null,
  ]);

  return getDressStage(dressStageId);
}

/* Assignments and work sessions ------------------------------------------ */

const assignmentSelect = `
  SELECT
    pa.*,
    e.full_name AS employee_name,
    ps.stage_name,
    dps.stage_status,
    d.dress_id,
    d.dress_name
  FROM production_assignment pa
  JOIN employee e ON e.employee_id = pa.employee_id
  JOIN dress_production_stage dps ON dps.dress_stage_id = pa.dress_stage_id
  JOIN production_stage ps ON ps.stage_id = dps.stage_id
  JOIN dress d ON d.dress_id = dps.dress_id
`;

export async function listAssignments(filters: {
  dressStageId?: number;
  employeeId?: number;
}) {
  const result = await getPool().query(
    `${assignmentSelect}
     WHERE ($1::integer IS NULL OR pa.dress_stage_id = $1)
       AND ($2::integer IS NULL OR pa.employee_id = $2)
     ORDER BY pa.assignment_id DESC`,
    [filters.dressStageId ?? null, filters.employeeId ?? null],
  );

  return camelRows(result.rows);
}

export async function getAssignment(assignmentId: number) {
  const pool = getPool();
  const assignment = await pool.query(
    `${assignmentSelect} WHERE pa.assignment_id = $1`,
    [assignmentId],
  );

  if (!assignment.rows[0]) {
    throw new AppError(404, "Assignment not found.");
  }

  const sessions = await pool.query(
    `SELECT
       session_id,
       started_at,
       ended_at,
       ROUND(EXTRACT(EPOCH FROM (ended_at - started_at)) / 60, 1) AS minutes
     FROM employee_work_session
     WHERE assignment_id = $1
     ORDER BY session_id DESC`,
    [assignmentId],
  );

  return { ...camelRow(assignment.rows[0]), sessions: camelRows(sessions.rows) };
}

/** The pay type is taken from the employee record, so it always matches. */
export async function createAssignment(
  dressStageId: number,
  input: {
    employeeId: number;
    agreedPiecePayment?: number | null;
    notes?: string | null;
  },
) {
  const result = await writeQuery(
    `INSERT INTO production_assignment (
       dress_stage_id, employee_id, compensation_type,
       agreed_piece_payment, notes
     )
     SELECT $1, e.employee_id, e.compensation_type, $3, $4
     FROM employee e
     WHERE e.employee_id = $2
     RETURNING assignment_id`,
    [
      dressStageId,
      input.employeeId,
      input.agreedPiecePayment ?? null,
      input.notes ?? null,
    ],
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Employee not found.");
  }

  return getAssignment(result.rows[0].assignment_id);
}

export async function updateAssignmentStatus(
  assignmentId: number,
  status: "completed" | "cancelled",
) {
  const result = await writeQuery(
    `UPDATE production_assignment
     SET assignment_status = $2
     WHERE assignment_id = $1`,
    [assignmentId, status],
  );

  if (!result.rowCount) {
    throw new AppError(404, "Assignment not found.");
  }

  return getAssignment(assignmentId);
}

/** The first session also moves the assignment from assigned to in progress. */
export async function startWorkSession(assignmentId: number) {
  await withTransaction(async (client) => {
    await client.query(
      `UPDATE production_assignment
       SET assignment_status = 'in_progress'
       WHERE assignment_id = $1 AND assignment_status = 'assigned'`,
      [assignmentId],
    );
    await client.query(
      "INSERT INTO employee_work_session (assignment_id) VALUES ($1)",
      [assignmentId],
    );
  });

  return getAssignment(assignmentId);
}

export async function endWorkSession(assignmentId: number) {
  const result = await writeQuery(
    `UPDATE employee_work_session
     SET ended_at = clock_timestamp()
     WHERE assignment_id = $1 AND ended_at IS NULL`,
    [assignmentId],
  );

  if (!result.rowCount) {
    throw new AppError(409, "This assignment has no open work session.");
  }

  return getAssignment(assignmentId);
}
