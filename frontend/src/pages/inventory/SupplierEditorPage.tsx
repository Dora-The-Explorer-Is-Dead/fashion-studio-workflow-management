import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"

/*
 * Wireframe 36 — supplier editor.
 *
 * BACKEND: NO ENDPOINT YET (table supplier). Body: supplierName (required,
 * <= 150), contactPerson (<= 100), phone (<= 20), email (<= 255), address,
 * notes, isActive.
 */
export default function SupplierEditorPage() {
  return (
    <Screen
      section="Inventory"
      title="Supplier editor"
      subtitle="Supplier contact details"
      actions={<ActionButton label="Save supplier" to="/inventory/suppliers" demoSave />}
    >
      <FormCard
        fields={[
          { label: "Supplier name", name: "supplierName", value: "Test Fabric Suppliers", required: true, maxLength: 150 },
          { label: "Contact person", name: "contactPerson", value: "Usman Ahmed", maxLength: 100 },
          { label: "Phone", name: "phone", type: "tel", value: "03000000002", maxLength: 20 },
          { label: "Email", name: "email", type: "email", value: "supplier@example.com", maxLength: 255 },
          { label: "Address", name: "address", value: "Karachi" },
        ]}
      />
    </Screen>
  )
}
