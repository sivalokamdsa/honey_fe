import { useEffect, useState } from "react";
import { fetchMyOrders, type MyOrder } from "../api/orders";
import { ApiError } from "../api/registrations";
import SiteNav from "../components/SiteNav";
import Header from "../components/Header";
import { formatINR } from "../lib/pricing";
import "./Register.css";
import "./Admin.css";

export default function MyOrders() {
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchMyOrders(controller.signal)
      .then(setOrders)
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(
          err instanceof ApiError ? err.message : "Could not load your orders.",
        );
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <SiteNav />

      <Header>
        <p className="tag">Orders you have placed.</p>
      </Header>

      <main>
        <div className="register-card admin-card">
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          {!error && !orders && <p>Loading…</p>}
          {orders && orders.length === 0 && (
            <p>You have no orders yet.</p>
          )}
          {orders && orders.length > 0 && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Placed</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.orderId}>
                      <td>{o.orderId}</td>
                      <td>{new Date(o.createdAt).toLocaleString()}</td>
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
