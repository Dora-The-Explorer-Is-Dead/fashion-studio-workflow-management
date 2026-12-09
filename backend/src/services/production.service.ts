import { getPool } from "../config/database.js";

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
  const pool = getPool();

  const result = await pool.query(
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
  const pool = getPool();

  const result = await pool.query(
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

export async function getProductionBoard() {
  const pool = getPool();

  const result = await pool.query(
    `SELECT
       d.dress_id AS "dressId",
       d.dress_name AS "dressName",
       d.dress_status AS "dressStatus",
       d.required_date AS "requiredDate",
       d.order_id AS "orderId",
       c.full_name AS "customerName",
       w.full_name AS "wearerName",
       COUNT(dps.dress_stage_id)::integer AS "totalStages",
       COUNT(dps.dress_stage_id)
         FILTER (WHERE dps.stage_status = 'completed')::integer
         AS "completedStages",
       COUNT(dps.dress_stage_id)
         FILTER (WHERE dps.stage_status = 'failed')::integer
         AS "failedStages",
       MIN(dps.due_at)
         FILTER (WHERE dps.stage_status NOT IN ('completed', 'cancelled'))
         AS "nextDueAt"
     FROM dress d
     JOIN customer_order o ON o.order_id = d.order_id
     JOIN customer c ON c.customer_id = o.customer_id
     JOIN wearer w ON w.wearer_id = d.wearer_id
     LEFT JOIN dress_production_stage dps
       ON dps.dress_id = d.dress_id
     WHERE d.dress_status = 'in_production'
     GROUP BY
       d.dress_id,
       d.dress_name,
       d.dress_status,
       d.required_date,
       d.order_id,
       c.full_name,
       w.full_name
     ORDER BY d.required_date NULLS LAST, d.dress_id`,
  );

  return result.rows;
}

export async function getDressProduction(dressId: number) {
  const pool = getPool();

  const dressResult = await pool.query(
    `SELECT
       d.dress_id AS "dressId",
       d.dress_name AS "dressName",
       d.dress_status AS "dressStatus",
       d.order_id AS "orderId",
       o.order_status AS "orderStatus"
     FROM dress d
     JOIN customer_order o ON o.order_id = d.order_id
     WHERE d.dress_id = $1`,
    [dressId],
  );

  if (dressResult.rowCount === 0) {
    return null;
  }

  const stagesResult = await pool.query(
    `SELECT
       dps.dress_stage_id AS "dressStageId",
       dps.stage_id AS "stageId",
       ps.stage_name AS "stageName",
       ps.display_order AS "displayOrder",
       dps.stage_status AS "stageStatus",
       dps.scheduled_start AS "scheduledStart",
       dps.due_at AS "dueAt",
       dps.started_at AS "startedAt",
       dps.completed_at AS "completedAt",
       dps.notes,
       dps.resolved_by_stage_id AS "resolvedByStageId"
     FROM dress_production_stage dps
     JOIN production_stage ps ON ps.stage_id = dps.stage_id
     WHERE dps.dress_id = $1
     ORDER BY ps.display_order, dps.dress_stage_id`,
    [dressId],
  );

  return {
    ...dressResult.rows[0],
    stages: stagesResult.rows,
  };
}

export async function scheduleDressStages(
  dressId: number,
  stages: ScheduledStageInput[],
) {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const dressResult = await client.query(
      `SELECT dress_id, dress_status
       FROM dress
       WHERE dress_id = $1
       FOR UPDATE`,
      [dressId],
    );

    if (dressResult.rowCount === 0) {
      throw new Error("Dress not found.");
    }

    if (!["pending", "in_production"].includes(dressResult.rows[0].dress_status)) {
      throw new Error("Stages can only be scheduled for pending or in-production dresses.");
    }

    const inserted = [];

    for (const stage of stages) {
      const result = await client.query(
        `INSERT INTO dress_production_stage (
           dress_id,
           stage_id,
           scheduled_start,
           due_at,
           notes
         )
         VALUES ($1, $2, $3, $4, $5)
         RETURNING
           dress_stage_id AS "dressStageId",
           dress_id AS "dressId",
           stage_id AS "stageId",
           stage_status AS "stageStatus",
           scheduled_start AS "scheduledStart",
           due_at AS "dueAt",
           notes`,
        [
          dressId,
          stage.stageId,
          stage.scheduledStart ?? null,
          stage.dueAt ?? null,
          stage.notes ?? null,
        ],
      );

      inserted.push(result.rows[0]);
    }

    await client.query("COMMIT");
    return inserted;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function startDressProduction(dressId: number) {
  const pool = getPool();

  await pool.query(
    "CALL sp_start_production($1)",
    [dressId],
  );

  return getDressProduction(dressId);
}

export async function updateProductionStageStatus(
  dressStageId: number,
  status: "in_progress" | "completed" | "failed" | "cancelled",
  notes?: string | null,
) {
  const pool = getPool();

  const result = await pool.query(
    `UPDATE dress_production_stage
     SET
       stage_status = $2,
       notes = CASE
         WHEN $3::boolean THEN $4
         ELSE notes
       END
     WHERE dress_stage_id = $1
     RETURNING
       dress_stage_id AS "dressStageId",
       dress_id AS "dressId",
       stage_id AS "stageId",
       stage_status AS "stageStatus",
       scheduled_start AS "scheduledStart",
       due_at AS "dueAt",
       started_at AS "startedAt",
       completed_at AS "completedAt",
       notes,
       resolved_by_stage_id AS "resolvedByStageId"`,
    [
      dressStageId,
      status,
      notes !== undefined,
      notes ?? null,
    ],
  );

  return result.rows[0] ?? null;
}

export async function resolveFailedStage(
  dressStageId: number,
  resolvingStageId: number,
) {
  const pool = getPool();

  const result = await pool.query(
    `UPDATE dress_production_stage
     SET resolved_by_stage_id = $2
     WHERE dress_stage_id = $1
     RETURNING
       dress_stage_id AS "dressStageId",
       dress_id AS "dressId",
       stage_id AS "stageId",
       stage_status AS "stageStatus",
       resolved_by_stage_id AS "resolvedByStageId"`,
    [dressStageId, resolvingStageId],
  );

  return result.rows[0] ?? null;
}

export async function confirmOrder(orderId: number) {
  const pool = getPool();

  await pool.query(
    "CALL sp_confirm_order($1)",
    [orderId],
  );

  const result = await pool.query(
    `SELECT
       order_id AS "orderId",
       customer_id AS "customerId",
       order_date AS "orderDate",
       order_status AS "orderStatus",
       required_date AS "requiredDate",
       notes
     FROM customer_order
     WHERE order_id = $1`,
    [orderId],
  );

  return result.rows[0] ?? null;
}