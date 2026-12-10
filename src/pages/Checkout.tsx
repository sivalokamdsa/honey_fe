import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  createCheckoutOrder,
  verifyPayment,
  type CheckoutCustomer,
} from "../api/checkout";
import { fetchProducts, type Product } from "../api/products";
import { ApiError } from "../api/registrations";
import { useAuth } from "../auth/useAuth";
import SiteNav from "../components/SiteNav";
import {
  formatINR,
  savingsPaise,
  subtotalPaise,
  type CartLine,
} from "../lib/pricing";
import { loadRazorpay } from "../lib/razorpay";
import "./Checkout.css";
import { sampleProducts } from "../data/products";
import Header from "../components/Header";
const CART_KEY = "honey-cart";

/** Cart is productId -> quantity. Stored per browser, so it survives reloads. */
type Cart = Record<string, number>;

function readCart(): Cart {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(CART_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as Cart) : {};
  } catch {
    return {};
  }
}

function writeCart(cart: Cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // Storage blocked (private window): the cart still works for this visit.
  }
}

type Success = { orderId: string; paymentId: string };

export default function Checkout() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loadError] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart>(readCart);
  const { user } = useAuth();
  // Prefill from the logged-in user. The session only has name and phone,
  // so email and city stay blank for the customer to fill in.
  const [customer, setCustomer] = useState<CheckoutCustomer>(() => ({
    name: user?.fullName ?? "",
    phone: user?.phone ?? "",
    email: user?.email ?? "",
    city: user?.city ?? "",
  }));

  // If the user logs in while this page is open, fill only the empty fields
  // so anything they already typed is kept.
  const userName = user?.fullName;
  const userPhone = user?.phone;
  useEffect(() => {
    if (!userName && !userPhone) return;
    setCustomer((c) => ({
      ...c,
      name: c.name || userName || "",
      phone: c.phone || userPhone || "",
    }));
  }, [userName, userPhone]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [success, setSuccess] = useState<Success | null>(null);
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);

  // Close the product image modal with the Escape key.
  useEffect(() => {
    if (!previewProduct) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setPreviewProduct(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previewProduct]);

  useEffect(() => {
    const controller = new AbortController();
    fetchProducts(controller.signal)
      .then(setProducts)
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        // setLoadError(
        //   err instanceof ApiError ? err.message : "Could not load products.",
        // );
        setProducts(sampleProducts);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => writeCart(cart), [cart]);

  // Cart lines are derived from the fetched products. Unknown or out-of-stock
  // ids are dropped here, so stale localStorage never reaches the totals.
  const lines: CartLine[] = useMemo(() => {
    if (!products) return [];
    return products
      .filter((p) => p.inStock && (cart[p.id] ?? 0) > 0)
      .map((product) => ({ product, quantity: cart[product.id] }));
  }, [products, cart]);

  const subtotal = subtotalPaise(lines);
  const savings = savingsPaise(lines);

  function setQuantity(productId: string, quantity: number) {
    setCart((c) => {
      const next = { ...c };
      if (quantity <= 0) delete next[productId];
      else next[productId] = Math.min(quantity, 20);
      return next;
    });
  }

  function updateCustomer<K extends keyof CheckoutCustomer>(
    key: K,
    value: string,
  ) {
    setCustomer((c) => ({ ...c, [key]: value }));
    setFieldErrors((e) => ({ ...e, [key]: "" }));
  }

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!customer.name.trim()) errs.name = "Please enter your name.";
    if (!/^\+?\d{10,13}$/.test(customer.phone.trim()))
      errs.phone =
        "Enter a 10-digit phone number with or without country code.";
    if (customer.email && !/^\S+@\S+\.\S+$/.test(customer.email))
      errs.email = "Enter a valid email address.";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function onPay(e: FormEvent) {
    e.preventDefault();
    setPayError(null);
    if (lines.length === 0) return setPayError("Your cart is empty.");
    if (!validate()) return;

    setPaying(true);
    try {
      // 1. Backend re-prices the cart and opens a Razorpay order.
      const order = await createCheckoutOrder({
        items: lines.map((l) => ({
          productId: l.product.id,
          quantity: l.quantity,
        })),
        customer: {
          name: customer.name.trim(),
          phone: customer.phone.trim(),
          email: customer.email?.trim() || undefined,
          city: customer.city?.trim() || undefined,
        },
      });

      // Only an order still awaiting payment can be charged.
      if (order.status !== "created" || order.totalPaise <= 0) {
        throw new Error(
          "This order can no longer be paid. Please start again.",
        );
      }
      const internalOrderId = order.orderId;

      // 2. Open the Razorpay widget with the server's total, not ours.
      await loadRazorpay();
      if (!window.Razorpay) throw new Error("Payment gateway unavailable.");

      const rzp = new window.Razorpay({
        key: order.razorpayKeyId,
        amount: order.totalPaise,
        currency: order.currency,
        name: "తేనె",
        description: "Honey order",
        order_id: order.razorpayOrderId,
        prefill: {
          name: customer.name,
          email: customer.email || undefined,
          contact: customer.phone,
        },
        theme: { color: "#c97a26" },
        handler: async (response) => {
          // 3. Backend verifies the signature and stores the payment.
          try {
            const result = await verifyPayment({
              orderId: internalOrderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            setCart({});
            setSuccess({
              orderId: result.orderId,
              paymentId: result.paymentId,
            });
          } catch (err) {
            // Money was taken but confirmation failed: show the id so it can be traced.
            setPayError(
              `Payment received (${response.razorpay_payment_id}) but we could not confirm it. ` +
                (err instanceof ApiError ? err.message : "") +
                " Please contact us with this id.",
            );
          } finally {
            setPaying(false);
          }
        },
        modal: { ondismiss: () => setPaying(false) },
      });

      rzp.on("payment.failed", (r) => {
        setPayError(r.error.description || "Payment failed. Please try again.");
        setPaying(false);
      });
      rzp.open();
    } catch (err) {
      setPayError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
      setPaying(false);
    }
  }

  return (
    <>
      <SiteNav />
      <Header>
        <h1>చెక్అవుట్</h1>
        <p className="tag">Checkout · Secure payment via Razorpay</p>
      </Header>
      <main>
        {success ? (
          <div className="checkout-card success">
            <h2>ధన్యవాదాలు! Payment successful</h2>
            <p>
              Order <strong>{success.orderId}</strong>
              <br />
              Payment id <strong>{success.paymentId}</strong>
            </p>
            <p>We will contact you shortly with delivery details.</p>
          </div>
        ) : (
          <div className="checkout-grid">
            <section className="checkout-card">
              <h2>ఉత్పత్తులు · Products</h2>
              {loadError && <div className="form-error">{loadError}</div>}
              {!products && !loadError && <p>Loading products…</p>}
              {products && products.length === 0 && (
                <p>No products available.</p>
              )}

              <ul className="product-list">
                {products?.map((p) => {
                  const qty = cart[p.id] ?? 0;
                  return (
                    <li key={p.id} className="product-row">
                      <div>
                        <div className="product-name">
                          {p.name}
                          <button
                            type="button"
                            className="info-btn"
                            onClick={() => setPreviewProduct(p)}
                            aria-label={`About ${p.name}`}
                            title="View product image"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              width="16"
                              height="16"
                              aria-hidden="true"
                            >
                              <circle
                                cx="12"
                                cy="12"
                                r="10"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                              />
                              <line
                                x1="12"
                                y1="11"
                                x2="12"
                                y2="17"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                              />
                              <circle
                                cx="12"
                                cy="7.5"
                                r="1.3"
                                fill="currentColor"
                              />
                            </svg>
                            View product image
                          </button>
                        </div>
                        {p.description && (
                          <div className="product-desc">{p.description}</div>
                        )}
                        <div className="product-price">
                          {formatINR(p.pricePaise)}
                          {p.mrpPaise && p.mrpPaise > p.pricePaise && (
                            <s className="mrp">{formatINR(p.mrpPaise)}</s>
                          )}
                        </div>
                      </div>
                      {p.inStock ? (
                        <div className="qty">
                          <button
                            type="button"
                            onClick={() => setQuantity(p.id, qty - 1)}
                            disabled={qty === 0}
                            aria-label={`Decrease ${p.name}`}
                          >
                            −
                          </button>
                          <span aria-live="polite">{qty}</span>
                          <button
                            type="button"
                            onClick={() => setQuantity(p.id, qty + 1)}
                            disabled={qty >= 20}
                            aria-label={`Increase ${p.name}`}
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <span className="out-of-stock">Out of stock</span>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="summary">
                <div>
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                {savings > 0 && (
                  <div className="savings">
                    <span>You save</span>
                    <span>{formatINR(savings)}</span>
                  </div>
                )}
                <div className="total">
                  <span>Total (estimate)</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                <p className="hint">
                  Final amount is confirmed by the server before payment.
                </p>
              </div>
            </section>

            <section className="checkout-card">
              <h2>వివరాలు · Your details</h2>
              <form onSubmit={onPay} noValidate>
                <Field
                  label="Full name *"
                  value={customer.name}
                  error={fieldErrors.name}
                  onChange={(v) => updateCustomer("name", v)}
                />
                <Field
                  label="Phone *"
                  type="tel"
                  inputMode="numeric"
                  value={customer.phone}
                  error={fieldErrors.phone}
                  onChange={(v) => updateCustomer("phone", v)}
                />
                <Field
                  label="Email"
                  type="email"
                  value={customer.email ?? ""}
                  error={fieldErrors.email}
                  onChange={(v) => updateCustomer("email", v)}
                />
                <Field
                  label="City"
                  value={customer.city ?? ""}
                  error={fieldErrors.city}
                  onChange={(v) => updateCustomer("city", v)}
                />

                {payError && <div className="form-error">{payError}</div>}

                <button
                  type="submit"
                  className="pay-btn"
                  disabled={paying || lines.length === 0}
                >
                  {paying
                    ? "Processing…"
                    : `Pay ${formatINR(subtotal)} with Razorpay`}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>

      {previewProduct && (
        <div className="modal-backdrop" onClick={() => setPreviewProduct(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3 id="product-modal-title">{previewProduct.name}</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setPreviewProduct(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            {previewProduct.imageUrl ? (
              <img
                className="modal-image"
                src={previewProduct.imageUrl}
                alt={previewProduct.name}
              />
            ) : (
              <p className="modal-empty">
                No image available for this product.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Field({
  label,
  error,
  value,
  onChange,
  type = "text",
  inputMode,
}: {
  label: string;
  value: string;
  error?: string;
  onChange: (v: string) => void;
  type?: string;
  inputMode?: "numeric";
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
      />
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
