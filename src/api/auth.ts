import { ApiError } from "./registrations";
import { authHeaders, notifyIfUnauthorized } from "./client";
import type { Session } from "../lib/session";

/**
 * Accepts both response shapes the backend may send:
 *   { token, user: { id, fullName, phone, role } }
 *   { token, id, fullName, phone, role, expiresAt }   (flat)
 * and returns the nested Session the rest of the app stores and reads.
 */
function toSession(raw: unknown, status: number): Session {
  const r = (raw ?? {}) as Record<string, unknown>;
  const u = (r.user && typeof r.user === "object" ? r.user : r) as Record<
    string,
    unknown
  >;

  const token = typeof r.token === "string" ? r.token : "";
  if (!token || typeof u.id !== "string") {
    throw new ApiError("Unexpected response from the server.", status);
  }

  return {
    token,
    user: {
      id: u.id,
      fullName: String(u.fullName ?? ""),
      phone: String(u.phone ?? ""),
      email: String(u.email ?? ""),
      city: String(u.city ?? ""),
      address: String(u.address ?? ""),

      // The server sends "USER" / "ADMIN"; compare case-insensitively.
      role: String(u.role ?? "").toLowerCase() === "admin" ? "admin" : "user",
    },
  };
}

export type LoginInput = {
  phone: string;
  password: string;
};

/**
 * POST /api/v1/auth/login. Expects `{ token, user: { id, fullName, phone, role } }`.
 * The caller stores the session (see AuthProvider). 401 (detail:
 * "Invalid phone or password") is thrown as ApiError.
 */
export async function login(input: LoginInput): Promise<Session> {
  let res: Response;
  try {
    res = await fetch("/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Check your internet and try again.",
      0,
    );
  }

  if (res.ok) return toSession(await res.json(), res.status);

  const problem = await res.json().catch(() => ({}));
  throw new ApiError(
    problem.detail ?? "Something went wrong. Please try again.",
    res.status,
    problem.errors ?? {},
  );
}

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
};

/**
 * POST /api/v1/auth/change-password. Requires the logged-in user's token.
 * A 401 is passed to notifyIfUnauthorized, which logs the user out.
 */
export async function changePassword(
  input: ChangePasswordInput,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch("/api/v1/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify(input),
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Check your internet and try again.",
      0,
    );
  }

  if (res.ok) return;

  notifyIfUnauthorized(res);
  const problem = await res.json().catch(() => ({}));
  throw new ApiError(
    problem.detail ?? "Could not change the password. Please try again.",
    res.status,
    problem.errors ?? {},
  );
}
