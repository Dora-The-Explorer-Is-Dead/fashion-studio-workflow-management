import { getPool, withTransaction, writeQuery } from "../config/database.js";
import { AppError } from "../middleware/error-handler.js";
import type {
  CreateDressInput,
  CreateDressMeasurementInput,
  DressQuery,
} from "../validators/order.validators.js";

interface DressRow {
  dress_id: number;
  order_id: number;
  wearer_id: number;
  wearer_name: string;
  article_id: number | null;
  size_chart_size_id: number | null;
  measurement_id: number | null;
  dress_name: string;
  sizing_type: string;
  agreed_price: string;
  required_date: string | null;
  design_notes: string | null;
  dress_status: string;
}

function formatDress(row: DressRow) {
  return {
    dressId: row.dress_id,
    orderId: row.order_id,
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
  };
}

const dressSelect = `
  SELECT
    d.dress_id,
    d.order_id,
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
    d.dress_status
  FROM dress d
  JOIN wearer w ON w.wearer_id = d.wearer_id
`;

export async function listDresses(query: DressQuery) {
  const result = await getPool().query<DressRow>(
    `${dressSelect}
     WHERE ($1::integer IS NULL OR d.order_id = $1)
       AND ($2::integer IS NULL OR d.wearer_id = $2)
       AND ($3::text IS NULL OR d.dress_status = $3)
     ORDER BY d.dress_id DESC
     LIMIT $4 OFFSET $5`,
    [
      query.orderId ?? null,
      query.wearerId ?? null,
      query.status ?? null,
      query.limit,
      query.offset,
    ],
  );

  return result.rows.map(formatDress);
}

export async function getDressById(id: number) {
  const result = await getPool().query<DressRow>(
    `${dressSelect} WHERE d.dress_id = $1`,
    [id],
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Dress not found.");
  }

  const measurement = await getPool().query(
    `SELECT
       size_label,
       source_chart_name,
       measurements,
       notes,
       recorded_at
     FROM dress_measurement
     WHERE dress_id = $1`,
    [id],
  );

  return {
    ...formatDress(result.rows[0]),
    garmentMeasurement: measurement.rows[0]
      ? {
          sizeLabel: measurement.rows[0].size_label,
          sourceChartName: measurement.rows[0].source_chart_name,
          measurements: measurement.rows[0].measurements,
          notes: measurement.rows[0].notes,
          recordedAt: measurement.rows[0].recorded_at,
        }
      : null,
  };
}

export async function createDress(input: CreateDressInput) {
  return withTransaction(async (client) => {
    const result = await client.query<DressRow>(
      `WITH inserted AS (
       INSERT INTO dress (
         order_id,
         wearer_id,
         article_id,
         size_chart_size_id,
         measurement_id,
         dress_name,
         sizing_type,
         agreed_price,
         required_date,
         design_notes
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *
     )
     SELECT
       i.dress_id,
       i.order_id,
       i.wearer_id,
       w.full_name AS wearer_name,
       i.article_id,
       i.size_chart_size_id,
       i.measurement_id,
       i.dress_name,
       i.sizing_type,
       i.agreed_price,
       i.required_date,
       i.design_notes,
       i.dress_status
     FROM inserted i
     JOIN wearer w ON w.wearer_id = i.wearer_id`,
      [
        input.orderId,
        input.wearerId,
        input.articleId ?? null,
        input.sizeChartSizeId ?? null,
        input.measurementId ?? null,
        input.dressName,
        input.sizingType,
        input.agreedPrice,
        input.requiredDate ?? null,
        input.designNotes ?? null,
      ],
    );

    if (!result.rows[0]) {
      throw new AppError(400, "Could not create dress.");
    }

    const dress = formatDress(result.rows[0]);

    if (
      input.garmentMeasurements &&
      Object.keys(input.garmentMeasurements).length > 0
    ) {
      await client.query(
        `INSERT INTO dress_measurement (dress_id, measurements, notes)
       VALUES ($1, $2::jsonb, $3)`,
        [
          dress.dressId,
          JSON.stringify(input.garmentMeasurements),
          input.garmentNotes ?? null,
        ],
      );
    }

    return dress;
  });
}

/**
 * Remove a dress from a draft order. trg_protect_dress_measurement refuses to
 * delete the snapshot once the order is confirmed, which blocks the delete.
 */
export async function deleteDress(id: number) {
  await withTransaction(async (client) => {
    await client.query("DELETE FROM dress_measurement WHERE dress_id = $1", [
      id,
    ]);
    const result = await client.query("DELETE FROM dress WHERE dress_id = $1", [
      id,
    ]);

    if (result.rowCount === 0) {
      throw new AppError(404, "Dress not found.");
    }
  });
}

export async function createDressMeasurement(
  dressId: number,
  input: CreateDressMeasurementInput,
) {
  const result = await writeQuery(
    `INSERT INTO dress_measurement (
       dress_id,
       size_label,
       source_chart_name,
       measurements,
       notes
     )
     VALUES ($1, $2, $3, $4::jsonb, $5)
     RETURNING
       dress_id,
       size_label,
       source_chart_name,
       measurements,
       notes,
       recorded_at`,
    [
      dressId,
      input.sizeLabel ?? null,
      input.sourceChartName ?? null,
      JSON.stringify(input.measurements),
      input.notes ?? null,
    ],
  );

  const row = result.rows[0];

  return {
    dressId: row.dress_id,
    sizeLabel: row.size_label,
    sourceChartName: row.source_chart_name,
    measurements: row.measurements,
    notes: row.notes,
    recordedAt: row.recorded_at,
  };
}
