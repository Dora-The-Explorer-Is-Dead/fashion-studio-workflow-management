import { getPool, writeQuery } from "../config/database.js";
import { AppError } from "../middleware/error-handler.js";
import type {
  CreateChartSizeInput,
  CreateSizeChartInput,
  SizeChartQuery,
} from "../validators/catalogue.validators.js";

interface SizeChartRow {
  size_chart_id: number;
  chart_name: string;
  is_standard: boolean;
  is_active: boolean;
  created_at: Date;
  size_count?: number;
}

interface ChartSizeRow {
  size_chart_size_id: number;
  size_chart_id: number;
  size_label: string;
  measurements: Record<string, unknown>;
}

function formatChart(row: SizeChartRow) {
  return {
    sizeChartId: row.size_chart_id,
    chartName: row.chart_name,
    isStandard: row.is_standard,
    isActive: row.is_active,
    createdAt: row.created_at,
    sizeCount: row.size_count ?? 0,
  };
}

function formatChartSize(row: ChartSizeRow) {
  return {
    sizeChartSizeId: row.size_chart_size_id,
    sizeChartId: row.size_chart_id,
    sizeLabel: row.size_label,
    measurements: row.measurements,
  };
}

export async function listSizeCharts(query: SizeChartQuery) {
  const result = await getPool().query<SizeChartRow>(
    `SELECT
       size_chart_id, chart_name, is_standard, is_active, created_at,
       (SELECT COUNT(*) FROM size_chart_size s
        WHERE s.size_chart_id = size_chart.size_chart_id) AS size_count
     FROM size_chart
     WHERE
       ($1::text IS NULL OR chart_name ILIKE '%' || $1 || '%')
       AND ($2::boolean IS NULL OR is_active = $2)
     ORDER BY is_standard DESC, chart_name
     LIMIT $3 OFFSET $4`,
    [
      query.q || null,
      query.active === undefined ? null : query.active === "true",
      query.limit,
      query.offset,
    ],
  );

  return result.rows.map(formatChart);
}

export async function getSizeChartById(id: number) {
  const chartResult = await getPool().query<SizeChartRow>(
    `SELECT size_chart_id, chart_name, is_standard, is_active, created_at
     FROM size_chart
     WHERE size_chart_id = $1`,
    [id],
  );

  if (!chartResult.rows[0]) {
    throw new AppError(404, "Size chart not found.");
  }

  const sizesResult = await getPool().query<ChartSizeRow>(
    `SELECT size_chart_size_id, size_chart_id, size_label, measurements
     FROM size_chart_size
     WHERE size_chart_id = $1
     ORDER BY size_chart_size_id`,
    [id],
  );

  return {
    ...formatChart(chartResult.rows[0]),
    sizes: sizesResult.rows.map(formatChartSize),
  };
}

export async function createSizeChart(input: CreateSizeChartInput) {
  const result = await writeQuery<SizeChartRow>(
    `INSERT INTO size_chart (chart_name, is_standard)
     VALUES ($1, $2)
     RETURNING size_chart_id, chart_name, is_standard, is_active, created_at`,
    [input.chartName, input.isStandard ?? false],
  );

  return formatChart(result.rows[0]);
}

export async function setSizeChartActive(id: number, isActive: boolean) {
  const result = await writeQuery<SizeChartRow>(
    `UPDATE size_chart
     SET is_active = $1
     WHERE size_chart_id = $2
     RETURNING size_chart_id, chart_name, is_standard, is_active, created_at`,
    [isActive, id],
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Size chart not found.");
  }

  return formatChart(result.rows[0]);
}

export async function addSizeToChart(
  chartId: number,
  input: CreateChartSizeInput,
) {
  const chart = await getPool().query(
    `SELECT size_chart_id, is_active
     FROM size_chart
     WHERE size_chart_id = $1`,
    [chartId],
  );

  if (!chart.rows[0]) {
    throw new AppError(404, "Size chart not found.");
  }

  if (!chart.rows[0].is_active) {
    throw new AppError(409, "Cannot add sizes to an inactive chart.");
  }

  const result = await writeQuery<ChartSizeRow>(
    `INSERT INTO size_chart_size (
       size_chart_id,
       size_label,
       measurements
     )
     VALUES ($1, $2, $3::jsonb)
     RETURNING size_chart_size_id, size_chart_id, size_label, measurements`,
    [chartId, input.sizeLabel, JSON.stringify(input.measurements)],
  );

  return formatChartSize(result.rows[0]);
}

export async function updateChartSize(
  chartId: number,
  sizeId: number,
  input: CreateChartSizeInput,
) {
  const result = await writeQuery<ChartSizeRow>(
    `UPDATE size_chart_size
     SET size_label = $3, measurements = $4::jsonb
     WHERE size_chart_id = $1 AND size_chart_size_id = $2
     RETURNING size_chart_size_id, size_chart_id, size_label, measurements`,
    [chartId, sizeId, input.sizeLabel, JSON.stringify(input.measurements)],
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Size not found on this chart.");
  }

  return formatChartSize(result.rows[0]);
}
