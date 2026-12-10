import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { BrowserRouter } from "react-router-dom"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AppRoutes } from "@/routes/AppRoutes"
import { ApiError } from "@/services/api"

/** Writes refresh everything (see useAction in lib/data.ts), so reads can stay cached. */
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
