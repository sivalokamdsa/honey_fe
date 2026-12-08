import { ApiError } from "./registrations";
import { authHeaders, notifyIfUnauthorized } from "./client";

// Contract for GET /api/v1/orders (the logged-in customer's own orders).
// Assumed until the backend confirms (see docs/MY_ORDERS.md step 1):
//   - Response is a bare JSON array, newest first, no pagination.
//   - The server filters by the bearer token. The client sends no user id.
//   - Money fields are integer paise.

export type MyOrderItem = {
  productId: string;
  name: string;
  quantity: number;
  lineTotalPaise: number;
};

export type MyOrder = {
  orderId: string;
  status: string;
  items: MyOrderItem[];
  currency: string;
  totalPaise: number;
  createdAt: string;
};

/** GET /api/v1/orders. Requires a logged-in user's token. */
export async function fetchMyOrders(signal?: AbortSignal): Promise<MyOrder[]> {
  let res: Response;
  try {
    res = await fetch("/api/v1/orders", { headers: authHeaders(), signal });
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
      problem.detail ?? "ఆర్డర్లు లోడ్ కాలేదు · Could not load your orders.",
      res.status,
    );
  }
  return res.json();
}
