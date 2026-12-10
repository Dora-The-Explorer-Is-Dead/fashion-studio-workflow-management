import { Pool, types } from "pg";
import type { PoolClient, QueryResult, QueryResultRow } from "pg";
import { getRequestContext } from "./request-context.js";

// DATE stays "YYYY-MM-DD" instead of becoming a timezone-shifted JS Date.
types.setTypeParser(1082, (value) => value);
// NUMERIC and BIGINT (COUNT) arrive as numbers instead of strings.
types.setTypeParser(1700, (value) => Number(value));
types.setTypeParser(20, (value) => Number(value));

let pool: Pool | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
      // CURRENT_DATE defaults must mean the studio's day, as in the views.
      options: "-c timezone=Asia/Karachi",
      ssl:
        process.env.DB_SSL === "true"
          ? { rejectUnauthorized: true }
          : undefined,
    });

    pool.on("error", (error) => {
      console.error("Unexpected PostgreSQL pool error:", error);
    });
  }

  return pool;
}

export async function verifyDatabaseConnection(): Promise<void> {
  const result = await getPool().query(`
    SELECT
      current_database() AS database,
      current_user AS user,
      NOW() AS connected_at
  `);

  console.log("Connected to PostgreSQL:", result.rows[0].database);
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

/**
 * Run writes in one transaction, on behalf of the signed-in user.
 *
 * app.user_id is what fn_audit_changes() reads to fill audit_log.user_id, so
 * every INSERT, UPDATE, DELETE and CALL must go through here (or writeQuery).
 * RAISE NOTICE / WARNING messages from procedures are collected and returned
 * to the client with the response (see middleware/authenticate.ts).
 */
export async function withTransaction<T>(
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const context = getRequestContext();
  const client = await getPool().connect();
  const notices: { severity: string; message: string }[] = [];
  const onNotice = (notice: { severity?: string; message?: string }) => {
    notices.push({
      severity: notice.severity ?? "NOTICE",
      message: notice.message ?? "",
    });
  };

  client.on("notice", onNotice);

  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.user_id', $1, TRUE)", [
      context ? String(context.userId) : "",
    ]);
    const result = await work(client);
    await client.query("COMMIT");
    context?.notices.push(...notices);
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.off("notice", onNotice);
    client.release();
  }
}

/** A single audited write. */
export function writeQuery<R extends QueryResultRow = any>(
  text: string,
  values?: unknown[],
): Promise<QueryResult<R>> {
  return withTransaction((client) => client.query<R>(text, values));
}
