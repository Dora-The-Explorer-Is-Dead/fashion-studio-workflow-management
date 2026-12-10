import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"
import { COMPENSATION_TYPE_LABELS, toOptions } from "@/lib/enums"

/*
 * Wireframe 27 — employee editor. Routes: /employees/new, /employees/:employeeId/edit
 *
 * BACKEND: NO ENDPOINT YET (table employee). Body should match Employee in
 * services/types.ts minus employeeId:
 *   fullName (<= 100), jobTitle (<= 100, FREE TEXT in the schema: the select
 *   below is a convenience list, not a constraint), phone (<= 20),
 *   compensationType "wage" | "piece_rate", hireDate "YYYY-MM-DD"
 *   (defaults to today), isActive boolean, address, notes.
 * "Status" submits "true" / "false": convert with value === "true".
 */
export default function EmployeeEditorPage() {
  return (
    <Screen
      section="Employees"
      title="Employee editor"
      subtitle="Create or edit staff record"
      actions={<ActionButton label="Save employee" to="/employees" demoSave />}
    >
      <FormCard
        fields={[
          { label: "Full name", name: "fullName", placeholder: "Enter name", required: true, maxLength: 100 },
          { label: "Job title", name: "jobTitle", type: "select", required: true, options: ["Master Cutter", "Tailor"] },
          { label: "Phone", name: "phone", type: "tel", placeholder: "03XXXXXXXXX", maxLength: 20 },
          { label: "Hire date", name: "hireDate", type: "date", value: "2026-12-05" },
          { label: "Compensation type", name: "compensationType", type: "select", required: true, options: toOptions(COMPENSATION_TYPE_LABELS) },
          { label: "Address", name: "address", value: "Karachi" },
          { label: "Status", name: "isActive", type: "select", options: [{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }] },
        ]}
      />
    </Screen>
  )
}
