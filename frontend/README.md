# Frontend

The React application for the Fashion Studio Workflow Management System, built with TypeScript, Vite, React Query and Tailwind CSS.

Start the backend first, as described in the [main README](../README.md). Copy `.env.example` to `.env.local`, then:

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Checks types and builds into `dist/` |
| `npm run lint` | Runs ESLint |

`VITE_API_BASE_URL` in `.env.local` is the address of the API. Change it only if the backend does not run on port 5000.

See the [frontend guide](INTEGRATION.md) for how the code is organised.
