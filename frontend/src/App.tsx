import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { BrowserRouter } from "react-router-dom"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AppRoutes } from "@/routes/AppRoutes"
import { ApiError } from "@/services/api"

/**
 * React Query is the data layer for the backend integration (see the usage
 * notes at the top of services/resources.ts).
 *
 * Tuned for this backend: it rate-limits the whole API to 100 requests per
 * 15 minutes per IP (backend/src/app.ts). React Query's defaults, refetching
 * on every window focus and retrying each failure 3 times, would exhaust that
 * within minutes of normal use and every screen would start failing with 429.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data stays fresh for a minute; mutations invalidate what they change.
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      // Retry once, and only for network errors and 5xx. A 400/401/403/404/429
      // will not change by asking again.
      retry: (failureCount, error) =>
        failureCount < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
    mutations: { retry: false },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  )
}
