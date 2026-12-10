import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { USER_ROLE_LABELS } from "@/lib/enums"
import { users } from "@/services/mock/administration"

/*
 * Wireframe 45 — user management.
 *
 * BACKEND: only POST /api/auth/login and GET /api/auth/me exist. There is NO
 * endpoint to list, create or edit users yet (table app_user). Expected:
 * GET /api/users -> AppUser[] (services/types.ts), admin only.
 * Roles are the lowercase values in USER_ROLE_LABELS.
 */
export default function AdministrationPage() {
  return (
    <Screen
      section="Administration"
      title="User management"
      subtitle="Application accounts and access"
      actions={
        <>
          <ActionButton label="Audit log" to="/administration/audit-log" variant="outline" />
          <ActionButton label="Add user" to="/administration/users/new" />
        </>
      }
    >
      <TableCard
        title="Accounts"
        rows={users}
        columns={[
          { key: "fullName", header: "Name" },
          { key: "email", header: "Email" },
          { key: "role", header: "Role", format: (value) => USER_ROLE_LABELS[value] },
          { key: "isActive", header: "Status", format: (value) => (value ? "Active" : "Inactive") },
        ]}
        rowLink={(row) => `/administration/users/${row.userId}`}
        searchable
      />
    </Screen>
  )
}
