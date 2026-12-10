import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { USER_ROLE_LABELS, activeStatus } from "@/lib/enums"
import { formatDateTime } from "@/lib/format"
import { adminApi } from "@/services/resources"

/* Wireframe 45 — user management (administrators only). */
export default function AdministrationPage() {
  const page = useLoad(["users"], adminApi.users)

  return (
    <QueryView query={page}>
      {(users) => (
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
              { key: "lastLoginAt", header: "Last sign-in", format: formatDateTime },
              { key: "isActive", header: "Status", format: (value) => <StatusBadge status={activeStatus(value)} /> },
            ]}
            rowLink={(row) => `/administration/users/${row.userId}`}
            filters={["role"]}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
