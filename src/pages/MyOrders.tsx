import { useEffect, useState } from "react";
import { fetchMyOrders, type MyOrder } from "../api/orders";
import { ApiError } from "../api/registrations";
import Header from "../components/Header";
import SiteNav from "../components/SiteNav";
import { formatINR } from "../lib/pricing";
import "./Register.css";
import "./MyOrders.css";

const STATUS_LABELS: Record<string, string> = {
  created: "చెల్లింపు పెండింగ్ · Payment pending",
  paid: "చెల్లించబడింది · Paid",
};

function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export default function MyOrders() {
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  // Bumped by the retry button to run the load effect again.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    fetchMyOrders(controller.signal)
      .then((data) => {
        setOrders(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoadError(
          err instanceof ApiError
            ? err.message
            : "ఆర్డర్లు లోడ్ కాలేదు · Could not load your orders.",
        );
        setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <>
      <SiteNav />

      <Header>
        <p className="tag">మీ ఆర్డర్లు · My Orders</p>
      </Header>

      <main>
        <div className="register-card my-orders-card">
          {loading && <p>ఆర్డర్లు లోడ్ అవుతున్నాయి... · Loading orders…</p>}

          {!loading && loadError && (
            <div className="form-error" role="alert">
              <p>{loadError}</p>
              <button
                type="button"
                className="btn-honey"
                onClick={() => setAttempt((n) => n + 1)}
              >
                మళ్ళీ ప్రయత్నించండి · Try again
              </button>
            </div>
          )}

          {!loading && !loadError && orders && orders.length === 0 && (
            <div className="my-orders-empty">
              <p>
                మీరు ఇంకా ఆర్డర్ చేయలేదు · You have not placed any orders yet.
              </p>
              <a href="/#/" className="btn-honey">
                షాపింగ్ ప్రారంభించండి · Start shopping
              </a>
            </div>
          )}

          {!loading && !loadError && orders && orders.length > 0 && (
            <ul className="my-orders-list">
              {orders.map((order, index) => (
                <li key={order.orderId} className="my-order">
                  <div className="my-order-head">
                    <span className="my-order-id" title={"" + index + 1}>
                      ఆర్డర్ · Order {index + 1}
                    </span>
                    <span className="my-order-status">
                      {statusLabel(order.status)}
                    </span>
                  </div>
                  <p className="my-order-date">
                    {new Date(order.createdAt).toLocaleDateString("te-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>

                  <ul className="my-order-items">
                    {order.items.map((item) => (
                      <li key={item.productId}>
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <span>{formatINR(item.lineTotalPaise)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="my-order-total">
                    <span>మొత్తం · Total</span>
                    <strong>{formatINR(order.totalPaise)}</strong>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>

      <footer>
        <div className="hexline" />© Honey Product
      </footer>
    </>
  );
}
