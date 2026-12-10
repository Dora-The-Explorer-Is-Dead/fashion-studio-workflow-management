import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { getPool } from "../config/database.js";
import {
  getJwtSecret,
  JWT_EXPIRES_IN,
} from "../config/jwt.js";

import type { UserRole } from "../types/auth.js";
import type { LoginInput } from "../validators/auth.validators.js";

interface DatabaseUser {
  user_id: number;
  full_name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  is_active: boolean;
}

interface PublicUser {
  userId: number;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

export async function loginUser(
  credentials: LoginInput,
): Promise<LoginResult | null> {
  const result = await getPool().query<DatabaseUser>(
    `SELECT
       user_id,
       full_name,
       email,
       password_hash,
       role,
       is_active
     FROM app_user
     WHERE LOWER(email) = LOWER($1)
     LIMIT 1`,
    [credentials.email],
  );

  const user = result.rows[0];

  if (!user || !user.is_active) {
    return null;
  }

  const passwordMatches = await bcrypt.compare(
    credentials.password,
    user.password_hash,
  );

  if (!passwordMatches) {
    return null;
  }

  // Record the login while attributing the audit event
  // to the account that just authenticated.
  const client = await getPool().connect();

  try {
    await client.query("BEGIN");

    await client.query(
      "SELECT set_config('app.user_id', $1, TRUE)",
      [String(user.user_id)],
    );

    await client.query(
      `UPDATE app_user
       SET last_login_at = CURRENT_TIMESTAMP
       WHERE user_id = $1`,
      [user.user_id],
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  const publicUser: PublicUser = {
    userId: user.user_id,
    fullName: user.full_name,
    email: user.email,
    role: user.role,
  };

  const token = jwt.sign(
    {},
    getJwtSecret(),
    {
      subject: String(user.user_id),
      expiresIn: JWT_EXPIRES_IN,
    },
  );

  return {
    token,
    user: publicUser,
  };
}