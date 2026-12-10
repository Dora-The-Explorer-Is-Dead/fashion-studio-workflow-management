import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad, useRouteId } from "@/lib/data"
import { ACTIVE_OPTIONS } from "@/lib/enums"
import { inventoryApi } from "@/services/resources"

/* Wireframe 33 — /inventory/materials/new and /inventory/materials/:materialId/edit */
export default function MaterialEditorPage() {
  const materialId = useRouteId("materialId")
  const page = useLoad(["materials", materialId, "edit"], async () => (materialId ? inventoryApi.material(materialId) : null))

  return (
    <QueryView query={page}>
      {(material) => (
        <FormScreen
          section="Inventory"
          title={material ? "Edit material" : "Add material"}
          subtitle={material?.materialCode ?? "Stock is added afterwards, as a transaction"}
          submitLabel="Save material"
          success="Material saved"
          onSubmit={async (values) => {
            const input = {
              materialName: values.required("materialName"),
              category: values.required("category"),
              colour: values.text("colour"),
              unitOfMeasure: values.required("unitOfMeasure"),
              reorderLevel: values.number("reorderLevel") ?? 0,
              description: values.text("description"),
            }
            const saved = materialId
              ? await inventoryApi.updateMaterial(materialId, { ...input, isActive: values.required("isActive") === "true" })
              : await inventoryApi.createMaterial({ ...input, materialCode: values.required("materialCode") })
            return `/inventory/materials/${saved.materialId}`
          }}
        >
          <FormCard
            fields={[
              { label: "Material name", name: "materialName", value: material?.materialName, required: true, maxLength: 150 },
              { label: "Code", name: "materialCode", value: material?.materialCode, required: true, maxLength: 50, disabled: Boolean(material), hint: "Unique, and fixed once created" },
              { label: "Category", name: "category", value: material?.category, required: true, maxLength: 100, suggestions: ["Fabric", "Embellishment", "Trim", "Thread"] },
              { label: "Colour", name: "colour", value: material?.colour ?? "", maxLength: 100 },
              { label: "Unit", name: "unitOfMeasure", value: material?.unitOfMeasure, required: true, maxLength: 30, suggestions: ["metre", "piece", "spool"] },
              { label: "Reorder level", name: "reorderLevel", type: "number", value: String(material?.reorderLevel ?? 0), min: 0, step: 0.001, hint: "At or below this, stock is low" },
              ...(material
                ? [{ label: "Status", name: "isActive", type: "select" as const, value: String(material.isActive), options: ACTIVE_OPTIONS }]
                : []),
              { label: "Description", name: "description", type: "textarea", value: material?.description ?? "" },
            ]}
          />
        </FormScreen>
      )}
    </QueryView>
  )
}
