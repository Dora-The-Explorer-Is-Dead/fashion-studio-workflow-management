import { ConfirmButton } from "@/components/shared/ConfirmButton"
import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { TableCard } from "@/components/shared/TableCard"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { ACTIVE_OPTIONS, INVENTORY_TRANSACTION_LABELS } from "@/lib/enums"
import { formatAmount, formatDateTime } from "@/lib/format"
import { inventoryApi } from "@/services/resources"

/* Wireframe 36 — /inventory/suppliers/new and /inventory/suppliers/:supplierId */
export default function SupplierEditorPage() {
  const supplierId = useRouteId("supplierId")
  const action = useAction()
  const page = useLoad(["suppliers", supplierId, "edit"], async () => {
    if (!supplierId) return { supplier: null, purchases: [] }
    const [supplier, purchases] = await Promise.all([
      inventoryApi.supplier(supplierId),
      inventoryApi.transactions({ supplierId }),
    ])
    return { supplier, purchases }
  })

  return (
    <QueryView query={page}>
      {({ supplier, purchases }) => (
        <FormScreen
          section="Inventory"
          title={supplier ? "Edit supplier" : "Add supplier"}
          subtitle="Supplier contact details"
          actions={
            supplier && (
              <ConfirmButton
                label="Delete"
                title={`Delete ${supplier.supplierName}?`}
                description="Suppliers with purchases cannot be deleted. Make them inactive instead."
                disabled={action.busy}
                onConfirm={() =>
                  action.run(() => inventoryApi.removeSupplier(supplier.supplierId), {
                    success: "Supplier deleted",
                    to: "/inventory/suppliers",
                  })
                }
              />
            )
          }
          submitLabel="Save supplier"
          success="Supplier saved"
          onSubmit={async (values) => {
            const input = {
              supplierName: values.required("supplierName"),
              contactPerson: values.text("contactPerson"),
              phone: values.text("phone"),
              email: values.text("email"),
              address: values.text("address"),
              notes: values.text("notes"),
            }
            await (supplierId
              ? inventoryApi.updateSupplier(supplierId, { ...input, isActive: values.required("isActive") === "true" })
              : inventoryApi.createSupplier(input))
            return "/inventory/suppliers"
          }}
        >
          <FormCard
            fields={[
              { label: "Supplier name", name: "supplierName", value: supplier?.supplierName, required: true, maxLength: 150 },
              { label: "Contact person", name: "contactPerson", value: supplier?.contactPerson ?? "", maxLength: 100 },
              { label: "Phone", name: "phone", type: "tel", value: supplier?.phone ?? "", maxLength: 20 },
              { label: "Email", name: "email", type: "email", value: supplier?.email ?? "", maxLength: 255 },
              ...(supplier
                ? [{ label: "Status", name: "isActive", type: "select" as const, value: String(supplier.isActive), options: ACTIVE_OPTIONS }]
                : []),
              { label: "Address", name: "address", type: "textarea", value: supplier?.address ?? "" },
              { label: "Notes", name: "notes", type: "textarea", value: supplier?.notes ?? "" },
            ]}
          />
          {supplier && (
            <TableCard
              title="Purchases and returns"
              rows={purchases}
              emptyMessage="Nothing bought from this supplier yet"
              columns={[
                { key: "transactionDate", header: "Date", format: formatDateTime },
                { key: "materialName", header: "Material" },
                { key: "transactionType", header: "Type", format: (value) => INVENTORY_TRANSACTION_LABELS[value] },
                { key: "quantity", header: "Quantity", format: formatAmount },
                { key: "unitCost", header: "Unit cost", format: (value) => (value === null ? "—" : formatAmount(value)) },
                { key: "referenceNumber", header: "Reference" },
              ]}
            />
          )}
        </FormScreen>
      )}
    </QueryView>
  )
}
