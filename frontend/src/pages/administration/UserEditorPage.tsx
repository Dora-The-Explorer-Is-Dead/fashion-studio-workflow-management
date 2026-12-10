import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"
import { USER_ROLE_LABELS, toOptions } from "@/lib/enums"
import { employees } from "@/services/mock/employees"

/*
 * Wireframe 46 — user editor.
 *
 * BACKEND: NO ENDPOINT YET (table app_user). Body: fullName (<= 100), email
 * (<= 255, unique case-insensitively), role (lowercase value), employeeId |
 * null, isActive, and a password the SERVER hashes with bcrypt (max 72 bytes).
 * Never hash on the client, and never send password_hash.
 * Until this exists, the first admin is created with `npm run admin:create`
 * in the backend (scripts/create-admin.ts, using BOOTSTRAP_ADMIN_* in .env).
 */
export default function UserEditorPage() {
  return (
    <Screen
      section="Administration"
      title="User editor"
      subtitle="Create or edit application account"
      actions={<ActionButton label="Save user" to="/administration" demoSave />}
    >
      <FormCard
        fields={[
          { label: "Full name", name: "fullName", value: "Sales Staff", required: true, maxLength: 100 },
          { label: "Email", name: "email", type: "email", value: "sales@example.com", required: true, maxLength: 255 },
          { label: "Role", name: "role", type: "select", value: "sales", required: true, options: toOptions(USER_ROLE_LABELS) },
          {
            label: "Linked employee",
            name: "employeeId",
            type: "select",
            options: [{ value: "", label: "None" }, ...employees.map((employee) => ({ value: String(employee.employeeId), label: employee.fullName }))],
          },
          { label: "Password", name: "password", type: "password", placeholder: "Set securely" },
        ]}
      />
    </Screen>
  )
}
