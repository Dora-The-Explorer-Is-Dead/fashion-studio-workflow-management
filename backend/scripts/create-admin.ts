import "dotenv/config";

import bcrypt from "bcrypt";
import { z } from "zod";

import {
  getPool,
  closePool,
} from "../src/config/database.js";

const adminSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  password: z
    .string()
    .min(12, "Administrator password must be at least 12 characters.")
    .refine(
      (password) => Buffer.byteLength(password, "utf8") <= 72,
      "Password must not exceed 72 UTF-8 bytes.",
    ),
});

async function createAdmin() {
  const parsed = adminSchema.safeParse({
    name: process.env.BOOTSTRAP_ADMIN_NAME,
    email: process.env.BOOTSTRAP_ADMIN_EMAIL,
    password: process.env.BOOTSTRAP_ADMIN_PASSWORD,
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid administrator configuration: ${parsed.error.message}`,
    );
  }

  const { name, email, password } = parsed.data;
  const pool = getPool();

  const existingAdmin = await pool.query(
    `SELECT 1
     FROM app_user
     WHERE role = 'admin'
       AND is_active = TRUE
     LIMIT 1`,
  );

  if (existingAdmin.rowCount && existingAdmin.rowCount > 0) {
    throw new Error(
      "An active administrator already exists. Bootstrap cancelled.",
    );
  }

  const existingEmail = await pool.query(
    `SELECT 1
     FROM app_user
     WHERE LOWER(email) = LOWER($1)
     LIMIT 1`,
    [email],
  );

  if (existingEmail.rowCount && existingEmail.rowCount > 0) {
    throw new Error("An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const result = await pool.query(
    `INSERT INTO app_user (
       full_name,
       email,
       password_hash,
       role,
       is_active
     )
     VALUES ($1, $2, $3, 'admin', TRUE)
     RETURNING user_id, full_name, email, role`,
    [name, email, passwordHash],
  );

  console.log("Administrator account created successfully:");
  console.table(result.rows);
}

createAdmin()
  .catch((error) => {
    console.error("Administrator setup failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });