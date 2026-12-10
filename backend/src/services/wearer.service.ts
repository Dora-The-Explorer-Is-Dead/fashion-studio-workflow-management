import { getPool, writeQuery } from "../config/database.js";
import { AppError } from "../middleware/error-handler.js";

import type {
  WearerQuery,
  CreateWearerInput,
  UpdateWearerInput,
  CreateMeasurementInput,
} from "../validators/wearer.validators.js";

interface WearerRow {
  wearer_id: number;
  full_name: string;
  notes: string | null;
  measurement_count?: number;
  latest_measurement_date?: string | null;
}

interface MeasurementRow {
  measurement_id: number;
  wearer_id: number;
  measurement_date: string;
  chest: string | null;
  waist: string | null;
  hip: string | null;
  shoulder: string | null;
  sleeve_length: string | null;
  shirt_length: string | null;
  notes: string | null;
}

function formatWearer(row: WearerRow) {
  return {
    wearerId: row.wearer_id,
    fullName: row.full_name,
    notes: row.notes,
    measurementCount: row.measurement_count ?? 0,
    latestMeasurementDate: row.latest_measurement_date ?? null,
  };
}

function formatMeasurement(row: MeasurementRow) {
  return {
    measurementId: row.measurement_id,
    wearerId: row.wearer_id,
    measurementDate: row.measurement_date,
    chest: row.chest === null ? null : Number(row.chest),
    waist: row.waist === null ? null : Number(row.waist),
    hip: row.hip === null ? null : Number(row.hip),
    shoulder: row.shoulder === null ? null : Number(row.shoulder),
    sleeveLength:
      row.sleeve_length === null ? null : Number(row.sleeve_length),
    shirtLength:
      row.shirt_length === null ? null : Number(row.shirt_length),
    notes: row.notes,
  };
}

export async function listWearers(query: WearerQuery) {
  const result = await getPool().query<WearerRow>(
    `SELECT
       wearer_id,
       full_name,
       notes,
       (SELECT COUNT(*) FROM measurement m
        WHERE m.wearer_id = wearer.wearer_id) AS measurement_count,
       (SELECT MAX(m.measurement_date) FROM measurement m
        WHERE m.wearer_id = wearer.wearer_id) AS latest_measurement_date
     FROM wearer
     WHERE (
       $1::text IS NULL
       OR full_name ILIKE '%' || $1 || '%'
     )
     ORDER BY wearer_id DESC
     LIMIT $2 OFFSET $3`,
    [query.q?.trim() || null, query.limit, query.offset],
  );

  return result.rows.map(formatWearer);
}

export async function getWearerById(wearerId: number) {
  const result = await getPool().query<WearerRow>(
    `SELECT wearer_id, full_name, notes
     FROM wearer
     WHERE wearer_id = $1`,
    [wearerId],
  );

  const wearer = result.rows[0];

  if (!wearer) {
    throw new AppError(404, "Wearer not found.");
  }

  return formatWearer(wearer);
}

export async function createWearer(input: CreateWearerInput) {
  const result = await writeQuery<WearerRow>(
    `INSERT INTO wearer (full_name, notes)
     VALUES ($1, $2)
     RETURNING wearer_id, full_name, notes`,
    [input.fullName, input.notes ?? null],
  );

  return formatWearer(result.rows[0]);
}

export async function updateWearer(
  wearerId: number,
  input: UpdateWearerInput,
) {
  const columnMap = {
    fullName: "full_name",
    notes: "notes",
  } as const;

  const entries = Object.entries(input) as [
    keyof typeof columnMap,
    string | null,
  ][];

  const values: unknown[] = [];
  const assignments = entries.map(([key, value]) => {
    values.push(value);
    return `${columnMap[key]} = $${values.length}`;
  });

  values.push(wearerId);

  const result = await writeQuery<WearerRow>(
    `UPDATE wearer
     SET ${assignments.join(", ")}
     WHERE wearer_id = $${values.length}
     RETURNING wearer_id, full_name, notes`,
    values,
  );

  const wearer = result.rows[0];

  if (!wearer) {
    throw new AppError(404, "Wearer not found.");
  }

  return formatWearer(wearer);
}

export async function listMeasurements(wearerId: number) {
  const wearer = await getPool().query(
    "SELECT 1 FROM wearer WHERE wearer_id = $1",
    [wearerId],
  );

  if (wearer.rowCount === 0) {
    throw new AppError(404, "Wearer not found.");
  }

  const result = await getPool().query<MeasurementRow>(
    `SELECT
       measurement_id,
       wearer_id,
       measurement_date,
       chest,
       waist,
       hip,
       shoulder,
       sleeve_length,
       shirt_length,
       notes
     FROM measurement
     WHERE wearer_id = $1
     ORDER BY measurement_date DESC, measurement_id DESC`,
    [wearerId],
  );

  return result.rows.map(formatMeasurement);
}

export async function createMeasurement(
  wearerId: number,
  input: CreateMeasurementInput,
) {
  const result = await writeQuery<MeasurementRow>(
    `INSERT INTO measurement (
       wearer_id,
       measurement_date,
       chest,
       waist,
       hip,
       shoulder,
       sleeve_length,
       shirt_length,
       notes
     )
     VALUES (
       $1,
       COALESCE($2::date, CURRENT_DATE),
       $3, $4, $5, $6, $7, $8, $9
     )
     RETURNING
       measurement_id,
       wearer_id,
       measurement_date,
       chest,
       waist,
       hip,
       shoulder,
       sleeve_length,
       shirt_length,
       notes`,
    [
      wearerId,
      input.measurementDate ?? null,
      input.chest ?? null,
      input.waist ?? null,
      input.hip ?? null,
      input.shoulder ?? null,
      input.sleeveLength ?? null,
      input.shirtLength ?? null,
      input.notes ?? null,
    ],
  );

  return formatMeasurement(result.rows[0]);
}
