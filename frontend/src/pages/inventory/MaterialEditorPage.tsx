import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"

/*
 * Wireframe 33 — material editor. Routes: /inventory/materials/new, /inventory/materials/:materialId/edit
 *
 * BACKEND: NO ENDPOINT YET (table material). Body:
 *   materialName (<= 150), materialCode (<= 50, UNIQUE), category (<= 100, free
 *   text), colour, unitOfMeasure (<= 30, free text), reorderLevel >= 0 (up to
 *   3 decimals), description, isActive.
 * Stock is NOT a field: it comes from transactions (record an opening_stock
 * transaction for a new material).
 */
export default function MaterialEditorPage() {
  return (
    <Screen
      section="Inventory"
      title="Material editor"
      subtitle="Create or edit material"
      actions={<ActionButton label="Save material" to="/inventory" demoSave />}
    >
      <FormCard
        fields={[
          { label: "Material name", name: "materialName", value: "Pure Silk", required: true, maxLength: 150 },
          { label: "Code", name: "materialCode", value: "FAB-001", required: true, maxLength: 50, hint: "Must be unique" },
          { label: "Category", name: "category", type: "select", required: true, options: ["Fabric", "Trim"] },
          { label: "Colour", name: "colour", value: "Ivory", maxLength: 100 },
          { label: "Unit", name: "unitOfMeasure", type: "select", required: true, options: ["metre", "piece"] },
          { label: "Reorder level", name: "reorderLevel", type: "number", value: "10", min: 0, step: 0.001 },
        ]}
      />
    </Screen>
  )
}
