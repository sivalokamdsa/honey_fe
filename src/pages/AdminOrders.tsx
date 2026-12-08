import { useEffect, useState } from "react";
import {
  fetchOrders,
  ORDER_STATUSES,
  type AdminOrder,
  type OrderFilters,
} from "../api/admin";
import { ApiError } from "../api/registrations";
import SiteNav from "../components/SiteNav";
import Header from "../components/Header";
import { formatINR } from "../lib/pricing";
import "./Register.css";
import "./Admin.css";

const EMPTY_FILTERS: OrderFilters = { startDate: "", endDate: "", status: "" };

export default function AdminOrders() {
  const [filters, setFilters] = useState<OrderFilters>(EMPTY_FILTERS);
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rangeInvalid =
    !!filters.startDate &&
    !!filters.endDate &&
    filters.endDate < filters.startDate;

  useEffect(() => {
    if (rangeInvalid) return;
    const controller = new AbortController();
    setOrders(null);
    setError(null);
    fetchOrders(filters, controller.signal)
      .then(setOrders)
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(
          err instanceof ApiError ? err.message : "Could not load orders.",
        );
      });
    return () => controller.abort();
  }, [filters, rangeInvalid]);

  function update<K extends keyof OrderFilters>(key: K, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <>
      <SiteNav />

      <Header>
        <p className="tag">Orders placed on the site.</p>
      </Header>

      <main>
        <div className="register-card admin-card">
          <div className="admin-filters">
            <div className="field">
              <label htmlFor="start-date">From</label>
              <input
                id="start-date"
                type="date"
                value={filters.startDate ?? ""}
                max={filters.endDate || undefined}
                onChange={(e) => update("startDate", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="end-date">To</label>
              <input
                id="end-date"
                type="date"
                value={filters.endDate ?? ""}
                min={filters.startDate || undefined}
                onChange={(e) => update("endDate", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="order-status">Status</label>
              <select
                id="order-status"
                value={filters.status ?? ""}
                onChange={(e) => update("status", e.target.value)}
              >
                <option value="">All statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="btn-honey admin-clear"
              onClick={() => setFilters(EMPTY_FILTERS)}
              disabled={
                !filters.startDate && !filters.endDate && !filters.status
              }
            >
              Clear
            </button>
          </div>

          {rangeInvalid && (
            <div className="form-error" role="alert">
              “To” date must be on or after “From” date.
            </div>
          )}
          {!rangeInvalid && error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          {!rangeInvalid && !error && !orders && <p>Loading…</p>}
          {!rangeInvalid && orders && orders.length === 0 && (
            <p>No orders match these filters.</p>
          )}
          {!rangeInvalid && orders && orders.length > 0 && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Placed</th>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>City</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o, index) => (
                    <tr key={o.orderId}>
                      <td>{index + 1}</td>
                      <td>{new Date(o.createdAt).toLocaleString()}</td>
                      <td>{o.customer.name}</td>
                      <td>{o.customer.phone}</td>
                      <td>{o.customer.city || "—"}</td>
                      <td>
                        {o.items
                          .map((i) => `${i.name} × ${i.quantity}`)
                          .join(", ") || "—"}
                      </td>
                      <td>{formatINR(o.totalPaise)}</td>
                      <td>{o.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <footer>
        <div className="hexline" />© Honey Product
      </footer>
    </>
  );
}
