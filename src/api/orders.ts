import { ApiError } from "./registrations";
import { authHeaders, notifyIfUnauthorized } from "./client";
import type { AdminOrder } from "./admin";

/**
 * One of the logged-in user's own orders. The customer block is left out:
 * the user already knows who they are.
 */
export type MyOrder = Omit<AdminOrder, "customer">;

/**
 * GET /api/v1/orders. Returns only the orders that belong to the user
 * identified by the bearer token. The frontend sends no user id; the
 * backend scopes the list from the token.
 */
export async function fetchMyOrders(signal?: AbortSignal): Promise<MyOrder[]> {
  let res: Response;
  try {
    res = await fetch("/api/v1/orders", {
      headers: authHeaders(),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(
      "Cannot reach the server. Check your internet and try again.",
      0,
    );
  }

  if (!res.ok) {
    notifyIfUnauthorized(res);
    const problem = await res.json().catch(() => ({}));
    throw new ApiError(
      problem.detail ?? "Could not load your orders.",
      res.status,
    );
  }
  return res.json();
}
