import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad, useRouteId } from "@/lib/data"
import { ACTIVE_OPTIONS, USER_ROLE_LABELS, toOptions } from "@/lib/enums"
import { adminApi, employeesApi } from "@/services/resources"
import type { UserRole } from "@/services/types"

/* Wireframe 46 — /administration/users/new and /administration/users/:userId */
export default function UserEditorPage() {
  const userId = useRouteId("userId")
  const page = useLoad(["users", userId, "edit"], async () => {
    const [user, employees] = await Promise.all([userId ? adminApi.user(userId) : null, employeesApi.list()])
    return { user, employees }
  })

  return (
    <QueryView query={page}>
      {({ user, employees }) => (
        <FormScreen
          section="Administration"
          title={user ? "Edit user" : "Add user"}
          subtitle={user?.email ?? "Create an application account"}
          submitLabel="Save user"
          success="User saved"
          onSubmit={async (values) => {
            const input = {
              fullName: values.required("fullName"),
              email: values.required("email"),
              role: values.required<UserRole>("role"),
              employeeId: values.number("employeeId"),
              isActive: values.required("isActive") === "true",
              password: values.password("password"),
            }
            await (userId ? adminApi.updateUser(userId, input) : adminApi.createUser(input))
            return "/administration"
          }}
        >
          <FormCard
            fields={[
              { label: "Full name", name: "fullName", value: user?.fullName, required: true, minLength: 2, maxLength: 100 },
              { label: "Email", name: "email", type: "email", value: user?.email, required: true, maxLength: 255 },
              { label: "Role", name: "role", type: "select", value: user?.role ?? "sales", options: toOptions(USER_ROLE_LABELS) },
              {
                label: "Linked employee",
                name: "employeeId",
                type: "select",
                value: String(user?.employeeId ?? ""),
                options: [
                  { value: "", label: "None" },
                  ...employees.map((employee) => ({ value: String(employee.employeeId), label: employee.fullName })),
                ],
              },
              {
                label: "Password",
                name: "password",
                type: "password",
                required: !user,
                minLength: 8,
                hint: user ? "Leave empty to keep the current password" : "At least 8 characters",
              },
              { label: "Status", name: "isActive", type: "select", value: String(user?.isActive ?? true), options: ACTIVE_OPTIONS },
            ]}
          />
        </FormScreen>
      )}
    </QueryView>
  )
}
