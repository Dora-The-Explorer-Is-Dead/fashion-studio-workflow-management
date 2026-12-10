import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

import { getPool } from "../config/database.js";
import {
  runWithRequestContext,
  type RequestContext,
} from "../config/request-context.js";
import { getJwtSecret } from "../config/jwt.js";

import type { UserRole } from "../types/auth.js";

interface UserRow {
  user_id: number;
  full_name: string;
  email: string;
  role: UserRole;
}

export const authenticate: RequestHandler = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  const token = authorization.slice(7);

  let decoded: string | JwtPayload;

  try {
    decoded = jwt.verify(token, getJwtSecret());
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired access token.",
    });
    return;
  }

  if (
    typeof decoded === "string" ||
    typeof decoded.sub !== "string" ||
    !/^\d+$/.test(decoded.sub)
  ) {
    res.status(401).json({
      success: false,
      message: "Invalid access token.",
    });
    return;
  }

  try {
    const userId = Number(decoded.sub);

    if (!Number.isSafeInteger(userId)) {
      res.status(401).json({
        success: false,
        message: "Invalid access token.",
      });
      return;
    }

    const result = await getPool().query<UserRow>(
      `SELECT user_id, full_name, email, role
       FROM app_user
       WHERE user_id = $1
         AND is_active = TRUE`,
      [userId],
    );

    const user = result.rows[0];

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Account is inactive or no longer exists.",
      });
      return;
    }

    req.user = {
      userId: user.user_id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
    };

    const context: RequestContext = { userId: user.user_id, notices: [] };

    // Add any RAISE NOTICE / WARNING output to the JSON response.
    const sendJson = res.json.bind(res);
    res.json = (body) =>
      sendJson(
        context.notices.length > 0
          ? { ...body, notices: context.notices }
          : body,
      );

    runWithRequestContext(context, () => next());
  } catch (error) {
    next(error);
  }
};
