# Frontend guide

Every screen reads and writes through the Express API. There is no mock data.

| File | What it does |
|---|---|
| `src/services/types.ts` | Request and response shapes |
| `src/services/resources.ts` | One typed function per endpoint |
| `src/services/api.ts` | Token, errors, and toasts for `RAISE NOTICE` / `WARNING` messages |
| `src/lib/data.ts` | `useLoad` to read, `useAction` for a button that writes |
| `src/lib/session.ts` | Signed-in user and which role sees what |
| `src/components/shared/QueryView.tsx` | Loading and error states |
| `src/components/shared/FormScreen.tsx` | A screen that is one form: submit, errors, navigation |

Rules to keep:

- **Never recompute what a view returns** (totals, balances, stock, progress, net pay).
- **Do not copy trigger rules into the UI.** Hide an action that makes no sense, and let the database explain any refusal.
- The backend's `authorize()` enforces roles. `ROLES` in `session.ts` only hides what would be refused.
- Dates are `YYYY-MM-DD`. For timestamps, use `toApiTimestamp(date, time)`, which adds the Karachi offset.
