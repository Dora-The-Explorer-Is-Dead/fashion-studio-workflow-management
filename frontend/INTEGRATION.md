# Backend integration guide

How to connect this frontend to the Express API on `feature/backend-api`
(`fashion-studio-workflow-management/backend`). Every page also carries a
`BACKEND:` comment naming its endpoint, payload and known gaps.

## Setup

1. Backend `.env`: `PORT=5000`, `CORS_ORIGIN=http://localhost:5173`.
2. Frontend `.env.local`: `VITE_API_BASE_URL=http://localhost:5000/api`.
3. Create the first admin in the backend: `npm run admin:create`.

## Where things live

| File | What it is |
|---|---|
| `src/services/types.ts` | The API contract: every request and response shape and enum, copied from the backend source and `schema.sql`. |
| `src/services/api.ts` | Axios client: JWT header, envelope unwrapping, `ApiError`, 401 -> `/login`. |
| `src/services/resources.ts` | One typed function per existing endpoint (`ordersApi.get`, `paymentsApi.create`...). |
| `src/services/mock/*` | Sample data in **exactly** the API's shape. |
| `src/lib/format.ts` | Dates, money, `ORD-001` refs, `summariseOrder()`. |
| `src/lib/enums.ts` | Enum value -> label maps, select options, order status rules. |

## Wiring a screen

The mocks already match the API, so replace the mock import with a query and
change nothing else:

```tsx
// before
import { orders } from "@/services/mock/orders"
// after
const { data: orders = [], isLoading, error } = useQuery({
  queryKey: ["orders"],
  queryFn: () => ordersApi.list(),
})
```

For forms: wrap the `FormCard` in a `<form>`, read `new FormData(form)` (each
field's `name` is the API key), convert numbers with `Number()` and empty
optional fields to `null`, call the `resources.ts` function, and show
`error.fieldErrors[name]` under the matching input. Search for `demoSave` to
find every save that is still faked.

## Rules that will bite

- **IDs are integers.** Routes use `/orders/1`, never `ORD-001`.
- **Send enum values, show labels.** `bank_transfer`, not "Bank transfer".
- **DATE columns arrive timezone-shifted** (`2026-11-19T19:00:00.000Z` for
  20 Nov). Always render with `formatDate()`; never `slice(0, 10)`.
- **The envelope differs:** customers and wearers wrap data
  (`data.customers`), everything else is bare. `resources.ts` handles it.
- **Database rule violations return a bare 500** with no reason. Validate in
  the UI first (e.g. `canTransition()` before changing order status).
- **Rate limit:** 100 requests / 15 min for the whole API. React Query is
  configured in `App.tsx` not to refetch on focus or retry 4xx.

## Backend gaps found while integrating

Endpoints exist for: auth, customers, wearers + measurements, collections,
articles, size charts, orders, dresses + garment measurements, payments.

Blocking or likely to cause bugs:

1. **DATE columns are converted to JS Dates** by node-postgres. One-line fix
   in `config/database.ts`: `pg.types.setTypeParser(1082, (v) => v)`.
2. **Trigger and constraint errors become a generic 500.** Map Postgres
   `RAISE EXCEPTION` (code `P0001`) to 409/422 with the message, and unique
   violations (`23505`, e.g. duplicate SKU) to 409, in `error-handler.ts`.
3. **Order cancellation**: `PATCH /orders/:id/status` takes no reason and
   fails while dresses are active. Expose `sp_cancel_order` instead.
4. **No money on orders**: list and detail return no total/paid/balance.
   Join `v_order_payment_summary` (the frontend mirrors it meanwhile).
5. **Order confirmation** needs a garment measurement on every dress, but
   `GET /orders/:id` doesn't say which dresses have one.

Nice to have: counts on list endpoints (orders per customer, measurements per
wearer, articles per collection, sizes per chart); a `q` search on orders;
editing/deleting size chart sizes; a body-measurement unit in the schema.

No endpoints yet: employees, compensation, attendance, payroll, production,
inventory, suppliers, deliveries, users, audit log, dashboard, reports. Their
expected shapes are in `types.ts`, derived from `schema.sql` and the views.
