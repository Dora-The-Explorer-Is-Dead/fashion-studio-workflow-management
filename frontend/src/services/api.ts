/**
 * HTTP client for the Express backend.
 *
 * Base URL comes from VITE_API_BASE_URL (.env.local), which must match the
 * backend's PORT: currently http://localhost:5000/api. The backend's
 * CORS_ORIGIN must in turn allow this app's origin (http://localhost:5173).
 *
 * What this file handles so individual screens don't have to:
 *   1. Attaches the JWT from login as "Authorization: Bearer <token>".
 *      Every route except /health and /auth/login requires it.
 *   2. Unwraps the { success, data } envelope (see unwrap()).
 *   3. Turns every failure into an ApiError with a readable message and, for
 *      400 validation failures, per-field errors you can map onto form fields.
 *   4. On an expired or invalid token (401), clears it and returns to /login.
 *
 * Typed functions for every existing endpoint live in services/resources.ts.
 */
import axios, { AxiosError } from "axios"

import type { ApiFailure, ApiFieldError, ApiSuccess } from "@/services/types"

const TOKEN_KEY = "fashion-studio.token"

/* ------------------------------------------------------------------ */
/* Token storage                                                       */
/* ------------------------------------------------------------------ */

/** The JWT expires after 8 hours (backend/src/config/jwt.ts). */
export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // Storage unavailable (private mode): the session lasts until reload.
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Nothing to clear.
  }
}

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */

export class ApiError extends Error {
  /** HTTP status, or 0 when the server could not be reached at all. */
  readonly status: number
  /** Per-field messages from a 400 validation failure, keyed by API field name. */
  readonly fieldErrors: Record<string, string>

  constructor(status: number, message: string, errors: ApiFieldError[] = []) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.fieldErrors = Object.fromEntries(errors.map((error) => [error.field, error.message]))
  }
}

function toApiError(error: AxiosError<ApiFailure>): ApiError {
  if (!error.response) {
    return new ApiError(0, "Cannot reach the server. Is the backend running on port 5000?")
  }

  const { status, data } = error.response
  const message = data?.message ?? error.message

  if (status === 429) {
    // app.ts limits the whole API to 100 requests per 15 minutes per IP, and
    // login to 10. Easy to hit while developing with React Query refetching.
    return new ApiError(status, "Too many requests. Wait a few minutes and try again.")
  }

  if (status === 500) {
    // The error handler hides every database error behind a generic 500, and
    // that includes business-rule rejections from triggers (illegal status
    // change, confirming an order without garment measurements, a duplicate
    // SKU...). Validate in the UI first; see canTransition() in lib/enums.
    return new ApiError(status, "The server rejected this action. Check the record's current state and try again.")
  }

  return new ApiError(status, message, data?.errors)
}

/* ------------------------------------------------------------------ */
/* Client                                                              */
/* ------------------------------------------------------------------ */

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { "Content-Type": "application/json" },
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiFailure>) => {
    const isLoginRequest = error.config?.url?.includes("/auth/login")
    // A wrong password on the login form is also a 401: let the form show it.
    if (error.response?.status === 401 && !isLoginRequest) {
      clearToken()
      if (window.location.pathname !== "/login") window.location.assign("/login")
    }
    return Promise.reject(toApiError(error))
  },
)

/**
 * Pull `data` out of the success envelope.
 *
 * WATCH OUT — the envelope is not consistent across modules:
 *   customers, wearers   ->  data is WRAPPED:  { data: { customers: [...] } }
 *   everything else      ->  data is BARE:     { data: [...] }
 * So for customers and wearers, also read the inner key. resources.ts already
 * does this, which is the main reason to call those functions instead of `api`.
 */
export function unwrap<T>(response: { data: ApiSuccess<T> }): T {
  return response.data.data
}
