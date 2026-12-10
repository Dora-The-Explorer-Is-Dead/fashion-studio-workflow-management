import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"

/*
 * Wireframe 49 — shared empty / error / confirm / loading states.
 *
 * WIRE THESE TO REAL QUERY STATE once screens use React Query:
 *   Loading -> isLoading      Empty -> data.length === 0
 *   Error   -> error instanceof ApiError ? error.message : "Something went wrong"
 *
 * CANCELLING AN ORDER — backend gap:
 *   This dialog collects a reason, but PATCH /api/orders/:id/status has no
 *   reason field. The database has sp_cancel_order(order_id, reason), which
 *   is not exposed. Also, a direct status change to "cancelled" is rejected
 *   while the order still has non-cancelled dresses (or any production
 *   activity), so through today's API it only works on an empty order.
 *   Suggested endpoint: POST /api/orders/:id/cancel { reason } -> sp_cancel_order.
 */
export default function OrderStatesPage() {
  return (
    <Screen
      section="Orders"
      title="Validation and confirmation states"
      subtitle="Shared interaction patterns"
      actions={<ActionButton label="Return to order" to="/orders/1" />}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Empty</CardTitle>
          </CardHeader>
          <CardContent className="py-4 text-center text-muted-foreground">
            No records match your filters
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-destructive">
              Garment measurements cannot change after confirmation
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Confirm</CardTitle>
          </CardHeader>
          <CardContent>
            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="outline" />}>
                Cancel order
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel this draft order?</AlertDialogTitle>
                  <AlertDialogDescription>Reason required</AlertDialogDescription>
                </AlertDialogHeader>
                <Input aria-label="Reason" placeholder="Reason for cancelling" />
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep order</AlertDialogCancel>
                  <AlertDialogAction>Cancel order</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Loading</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-muted-foreground">Retrieving records…</p>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      </div>
    </Screen>
  )
}
