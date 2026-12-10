import { useMutation, useQuery, useQueryClient, type Query, type QueryClient } from "@tanstack/react-query"
import { useNavigate, useParams } from "react-router-dom"
import { toast } from "sonner"

import { ApiError } from "@/services/api"

export const errorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : "Something went wrong. Please try again."

/** Load what one screen needs. Pass the result to <QueryView>. */
export function useLoad<T>(key: (string | number | undefined)[], load: () => Promise<T>) {
  return useQuery({ queryKey: key, queryFn: load })
}

/** An integer id from the route, or undefined on a /new route. */
export function useRouteId(name: string): number | undefined {
  const value = useParams()[name]
  return value === undefined ? undefined : Number(value)
}

/**
 * After a write, forget everything loaded except the session. One procedure
 * can change several tables: completing a stage may also complete the dress
 * and the order. Other screens are dropped so they never show old figures.
 */
export function refreshAll(queryClient: QueryClient) {
  const predicate = (query: Query) => query.queryKey[0] !== "me"
  queryClient.removeQueries({ type: "inactive", predicate })
  return queryClient.invalidateQueries({ predicate })
}

/** Run one write from a button, then refresh. */
export function useAction() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const mutation = useMutation({
    mutationFn: ({ write }: { write: () => Promise<unknown>; success?: string; to?: string }) => write(),
    onSuccess: (_, { success, to }) => {
      if (success) toast.success(success)
      void refreshAll(queryClient)
      if (to) navigate(to)
    },
    onError: (error) => toast.error(errorMessage(error), { duration: 7000 }),
  })

  return {
    busy: mutation.isPending,
    /** Leave out `success` when a procedure already reports what it did. */
    run: (write: () => Promise<unknown>, options: { success?: string; to?: string } = {}) =>
      mutation.mutate({ write, ...options }),
  }
}
