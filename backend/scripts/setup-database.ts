import "dotenv/config";
import { readFile } from "node:fs/promises";
import bcrypt from "bcrypt";
import { closePool, getPool } from "../src/config/database.js";

/**
 * Build the database named in DATABASE_URL from the files in /database.
 *
 *   npm run db:setup              structure and initial data
 *   npm run db:setup -- --demo    also load demo records and one login per role
 *   npm run db:setup -- --reset   ERASE the existing tables first
 */
const FILES = ["schema", "views", "functions", "procedures", "triggers", "seed"];

const DEMO_USERS = [
  ["Studio Admin", "admin@studio.test", "admin", null],
  ["Studio Manager", "manager@studio.test", "manager", null],
  ["Sales Desk", "sales@studio.test", "sales", null],
  ["Ahmed Khan", "production@studio.test", "production", "Ahmed Khan"],
  ["Store Keeper", "inventory@studio.test", "inventory", null],
  ["Accounts Office", "accounts@studio.test", "accounts", null],
] as const;

const demo = process.argv.includes("--demo");
const reset = process.argv.includes("--reset");

async function run() {
  const demoPassword = process.env.DEMO_PASSWORD;

  if (demo && (!demoPassword || demoPassword.length < 8)) {
    throw new Error("Set DEMO_PASSWORD (at least 8 characters) in .env first.");
  }

  // One connection, so the demo script's pg_temp helpers stay visible.
  const client = await getPool().connect();

  try {
    const existing = await client.query(
      `SELECT current_database() AS database,
              to_regclass('public.customer') IS NOT NULL AS has_tables`,
    );
    const { database, has_tables: hasTables } = existing.rows[0];

    if (hasTables && !reset) {
      throw new Error(
        `${database} already has tables. Add --reset to erase them and start again.`,
      );
    }

    if (hasTables) {
      console.log(`Erasing every table in ${database}...`);
      await client.query("DROP SCHEMA public CASCADE");
      await client.query("CREATE SCHEMA public");
    }

    for (const name of demo ? [...FILES, "demo_data"] : FILES) {
      const file = new URL(`../../database/${name}.sql`, import.meta.url);
      await client.query(await readFile(file, "utf8"));
      console.log(`  ${name}.sql`);
    }

    if (demo) {
      const hash = await bcrypt.hash(demoPassword!, 12);

      for (const [fullName, email, role, employee] of DEMO_USERS) {
        await client.query(
          `INSERT INTO app_user (full_name, email, role, password_hash, employee_id)
           VALUES ($1, $2, $3, $4, (SELECT employee_id FROM employee WHERE full_name = $5))`,
          [fullName, email, role, hash, employee],
        );
      }

      console.log("\nSign in with DEMO_PASSWORD and any of:");
      DEMO_USERS.forEach(([, email]) => console.log(`  ${email}`));
    }

    console.log(`\n${database} is ready.`);
  } finally {
    client.release();
  }
}

run()
  .catch((error) => {
    console.error("Database setup failed:", error.message);
    process.exitCode = 1;
  })
  .finally(closePool);
