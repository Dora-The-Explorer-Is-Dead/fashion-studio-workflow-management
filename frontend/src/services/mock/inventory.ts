/**
 * NO ENDPOINT YET. Tables material, supplier, inventory_transaction; view
 * v_inventory_stock; procedure sp_record_inventory_transaction.
 *
 * Materials are identified by integer materialId. materialCode ("FAB-001") is
 * unique but is a display value; routes use the id.
 */
import type { InventoryTransaction, MaterialStock, Supplier } from "@/services/types"

/** Rows of view v_inventory_stock: the material plus its computed stock. */
export const materials: MaterialStock[] = [
  {
    materialId: 1,
    materialCode: "FAB-001",
    materialName: "Pure Silk",
    category: "Fabric",
    colour: "Ivory",
    unitOfMeasure: "metre",
    reorderLevel: 10,
    description: null,
    isActive: true,
    availableStock: 7.5,
    stockStatus: "low_stock",
    quantityBelowThreshold: 2.5,
  },
  {
    materialId: 2,
    materialCode: "TRM-002",
    materialName: "Gold trim",
    category: "Trim",
    colour: "Gold",
    unitOfMeasure: "metre",
    reorderLevel: 5,
    description: null,
    isActive: true,
    availableStock: 25,
    stockStatus: "in_stock",
    quantityBelowThreshold: 0,
  },
]

/**
 * Material 1's history. quantity is ALWAYS positive in the database; the sign
 * shown on screen comes from the type (STOCK_INCREASING in lib/enums).
 * These reconcile with availableStock: 10 - 3 + 0.5 = 7.5 metres.
 * The old sample used "Return", which matches two database types
 * (production_return / supplier_return); each is now explicit.
 */
export const transactions: InventoryTransaction[] = [
  {
    transactionId: 1,
    materialId: 1,
    supplierId: 1,
    dressId: null,
    transactionType: "purchase",
    quantity: 10,
    unitCost: 1200,
    transactionDate: "2026-12-01T06:00:00.000Z",
    referenceNumber: "INV-001",
    notes: null,
  },
  {
    transactionId: 2,
    materialId: 1,
    supplierId: null,
    dressId: 1,
    transactionType: "consumption",
    quantity: 3,
    unitCost: null,
    transactionDate: "2026-12-06T06:00:00.000Z",
    referenceNumber: null,
    notes: null,
  },
  {
    transactionId: 3,
    materialId: 1,
    supplierId: null,
    dressId: 1,
    transactionType: "production_return",
    quantity: 0.5,
    unitCost: null,
    transactionDate: "2026-12-07T06:00:00.000Z",
    referenceNumber: null,
    notes: "Offcut returned",
  },
]

export const suppliers: Supplier[] = [
  {
    supplierId: 1,
    supplierName: "Test Fabric Suppliers",
    contactPerson: "Usman Ahmed",
    phone: "03000000002",
    email: "supplier@example.com",
    address: "Karachi",
    notes: null,
    isActive: true,
  },
]
