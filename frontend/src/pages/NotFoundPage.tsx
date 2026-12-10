import { Link } from "react-router-dom"

import { Screen } from "@/components/shared/Screen"

export default function NotFoundPage() {
  return (
    <Screen section="Not found" title="Page not found">
      <Link to="/dashboard" className="text-sm underline underline-offset-4">
        Back to dashboard
      </Link>
    </Screen>
  )
}
