import { ApiError } from "./registrations";
import { authHeaders, notifyIfUnauthorized } from "./client";

export type AdminRegistration = {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  city?: string;
  createdAt: string;
};

/** Order statuses the admin filter offers. The backend may add more. */
export const ORDER_STATUSES = ["created", "paid"] as const;

export type AdminOrderItem = {
  productId: string;
  name: string;
  quantity: number;
  lineTotalPaise: number;
};

export type AdminOrder = {
  orderId: string;
  status: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    city?: string;
  };
  items: AdminOrderItem[];
  currency: string;
  totalPaise: number;
  createdAt: string;
};

export type OrderFilters = {
  /** yyyy-mm-dd, inclusive. */
  startDate?: string;
  /** yyyy-mm-dd, inclusive. */
  endDate?: string;
  /** One of ORDER_STATUSES. Omit for all statuses. */
  status?: string;
};

/**
 * GET /api/v1/admin/orders?startDate=&endDate=&status=. Requires an admin
 * token. Empty filter values are left out of the query string.
 */
export async function fetchOrders(
  filters: OrderFilters,
  signal?: AbortSignal,
): Promise<AdminOrder[]> {
  const params = new URLSearchParams();
  if (filters.startDate) params.set("startDate", filters.startDate);
  if (filters.endDate) params.set("endDate", filters.endDate);
  if (filters.status) params.set("status", filters.status);
  const query = params.toString();
  const url = `/api/v1/admin/orders${query ? `?${query}` : ""}`;

  let res: Response;
  try {
    res = await fetch(url, { headers: authHeaders(), signal });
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
    throw new ApiError(problem.detail ?? "Could not load orders.", res.status);
  }
  return res.json();
}

/** GET /api/v1/admin/registrations. Requires an admin token. */
export async function fetchRegistrations(
  signal?: AbortSignal,
): Promise<AdminRegistration[]> {
  let res: Response;
  try {
    res = await fetch("/api/v1/admin/registrations", {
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
      problem.detail ?? "Could not load registrations.",
      res.status,
    );
  }
  return res.json();
}
