# My Orders: implementation guide

This guide is for building a **My Orders** page. A logged-in customer opens it to see the orders they have placed. The page calls `GET /api/v1/orders`.

Work through the steps in order. Each step is small and can be finished and checked before moving on.

---

## 0. Ground rules (read first)

These come from `CLAUDE.md` and `docs/CHECKOUT.md`. Keep them in mind for every step.

- **Money is integer paise.** Format for display only, with `formatINR()`. Never do arithmetic on rupee floats.
- **The backend is the source of truth.** Show the totals and statuses the server returns. Do not recompute them in the browser.
- **Auth header.** Spread `authHeaders()` from `src/api/client.ts` into the request headers. Do not build the `Authorization` header by hand.
- **On 401, do nothing special.** Call `notifyIfUnauthorized(res)` and let the auth provider log the user out. Do not clear `localStorage` yourself.
- **Do not put tokens or personal data in the URL.** Query parameters are fine for filters such as `status` or `page`.
- **Keep Telugu UI copy intact.** Match the tone of the existing pages.

---

## 1. Confirm the backend contract

There is no written spec for `GET /api/v1/orders` in this repo yet. Before writing types, confirm these with the backend:

| Question | Assumed until confirmed |
|---|---|
| Response shape | A JSON array of orders, or `{ items: [...] }`? Pick one. |
| Which orders come back | Only the logged-in user's orders. The server must filter by the token, not by a query parameter from the client. |
| Order fields | `orderId`, `status`, `items`, `currency`, `totalPaise`, `createdAt` (same as `AdminOrder` in `src/api/admin.ts`). |
| Item fields | `productId`, `name`, `quantity`, `lineTotalPaise`. |
| Sort order | Newest first, assumed. |
| Pagination | None, assumed. Ask the backend if a customer can have many orders. |
| Errors | `401` when the token is missing or invalid. `detail` in the error body. |

Write the answers into the table above, or into a comment at the top of `src/api/orders.ts`, before continuing.

---

## 2. Add the API module: `src/api/orders.ts`

Create one file. Follow the shape of `src/api/checkout.ts`.

Do the following:

1. Import `ApiError` from `./registrations` and `authHeaders`, `notifyIfUnauthorized` from `./client`.
2. Define a `MyOrder` type and a `MyOrderItem` type. Use the field names from step 1. Use `number` for all `...Paise` fields.
3. Write one exported function, `fetchMyOrders(signal?: AbortSignal): Promise<MyOrder[]>`.
   - Call `fetch("/api/v1/orders", { headers: authHeaders(), signal })`.
   - Wrap the `fetch` call in try/catch. On a network failure throw `new ApiError("Cannot reach the server. Check your internet and try again.", 0)`. This is the same message `checkout.ts` uses.
   - If `res.ok` is false, call `notifyIfUnauthorized(res)`, read the body with `.json().catch(() => ({}))`, and throw `new ApiError(problem.detail ?? "...", res.status)`.
   - If `res.ok` is true, return the parsed body. If you chose the `{ items }` shape in step 1, return `.items` here.
4. Do not add a `Content-Type` header. This is a GET with no body.

**Check:** `npx tsc -p tsconfig.app.json --noEmit` passes.

---

## 3. Add the page: `src/pages/MyOrders.tsx`

Create the page with these parts, in this order:

1. **Layout.** Copy the structure of `src/pages/AboutUs.tsx`: `<SiteNav />`, then `<Header>` with a title tag, then a `<main>` with a card section. Add a matching `MyOrders.css` if you need styles, following `Contact.css` and `AboutUs.css`.
2. **State.** Use three pieces of state: `orders` (`MyOrder[] | null`), `loadError` (string or null), and `loading` (boolean). Start `loading` as `true`.
3. **Load on mount.** In a `useEffect`, create an `AbortController`, call `fetchMyOrders(controller.signal)`, and set the state. Ignore `AbortError`. Return `() => controller.abort()` as the cleanup. Use the `react-hooks` rules from the lint config.
4. **Render the four states:**
   - Loading: a short Telugu message, e.g. "ఆర్డర్లు లోడ్ అవుతున్నాయి...".
   - Error: show `loadError` and a retry button that calls the same load function again.
   - Empty (`orders.length === 0`): a message and a link to `/#/` to shop. Use `Link` or `<a href="/#/">` for this, not `NavLink`.
   - List: one card per order.

**Check:** the page renders all four states when you force each one (for example, by stopping the backend).

---

## 4. Render each order card

For each order, show:

- Order id (shortened is fine, but keep the full id in the `title` attribute or in a copy-friendly line).
- Date from `createdAt`, formatted for the user's locale with `toLocaleDateString("te-IN")` or a similar call.
- Status, shown as a readable label. Map known values such as `created` and `paid` to Telugu labels. Show any unknown status as-is, because the backend may add more.
- Item list: `name`, `quantity`, and `formatINR(lineTotalPaise)` for each line.
- Order total: `formatINR(totalPaise)`.

Do not show a price per unit that you calculated yourself. Use `lineTotalPaise` and `totalPaise` from the server.

**Check:** a `totalPaise` of `12345` shows as the same value `formatINR` returns for it. Compare against how the checkout page displays amounts.

---

## 5. Protect the route

In `src/App.tsx`:

1. Import `MyOrders` from `./pages/MyOrders`.
2. Add a `<Route path="/my-orders">` wrapped in `<RequireAuth>`, the same way `/checkout` is wrapped. Logged-out visitors are sent to `/login`.
3. Add `/my-orders` to the access-rules comment at the top of `App.tsx`, under "any logged-in user".

The `RequireAuth` guard is UI only. The backend must still check the token on `/api/v1/orders`.

**Check:** open `/#/my-orders` in a private window. You should land on `/login`. After logging in, you should be sent back to `/my-orders`.

---

## 6. Add a nav link

In `src/components/SiteNav.tsx`, add a link to `/my-orders` next to the other logged-in links. Only show it when a session exists. Use the same `useAuth()` pattern that the nav already uses for the admin links, if there is one.

**Check:** the link is hidden when logged out and visible when logged in.

---

## 7. Final checks before you call it done

Run these from `web/`:

```sh
npm run lint
npx tsc -p tsconfig.app.json --noEmit
npm run build
```

Then test by hand:

- [ ] Logged out: `/#/my-orders` redirects to `/login`.
- [ ] Logged in, no orders: empty message shows.
- [ ] Logged in, with orders: each order shows its items and totals in rupees.
- [ ] Backend stopped: the error message shows and retry works after the backend is back.
- [ ] Token expired (401): the user is logged out. Check that you did not clear storage in your own code.
- [ ] Log in as a second user: they see only their own orders. (This checks the backend, but confirm it.)
- [ ] Telugu text is intact in headings, labels, and messages.
- [ ] Layout works at phone width with no horizontal scroll.

---

## Open questions to settle with the backend

1. Response shape: bare array or `{ items }`?
2. Are orders filtered to the caller on the server? (It must be.)
3. Is pagination needed?
4. Should a customer be able to cancel or see a payment id? (Not in this guide.)
