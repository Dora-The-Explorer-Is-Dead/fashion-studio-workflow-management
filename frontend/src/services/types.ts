/**
 * API CONTRACT — response and request shapes of the Express backend.
 *
 *   - Keys are camelCase; IDs are integers ("ORD-001" is display only).
 *   - Enum values mirror the CHECK constraints in database/schema.sql.
 *   - Totals, balances, stock, progress and health are columns of the
 *     database views (database/views.sql). Display them; never recompute them.
 */

/** DATE column: "YYYY-MM-DD". */
export type ApiDate = string
/** TIMESTAMPTZ column, ISO 8601. */
export type ApiTimestamp = string
/** Request value for a DATE column: "YYYY-MM-DD". */
export type IsoDateInput = string

/* ------------------------------------------------------------------ */
/* Envelope (backend/src/middleware/error-handler.ts + controllers)    */
/* ------------------------------------------------------------------ */

/** RAISE NOTICE / RAISE WARNING output of the procedures a request ran. */
export type DatabaseNotice = { severity: string; message: string }
export type ApiSuccess<T> = { message?: string; data: T; notices?: DatabaseNotice[] }

export type ApiFieldError = { field: string; message: string }

export type ApiFailure = {
  success: false
  message: string
  /** Present on 400 validation failures only. */
  errors?: ApiFieldError[]
}

/** Shared list query params. limit is 1-500, offset >= 0. */
export type PageQuery = { limit?: number; offset?: number }

/* ------------------------------------------------------------------ */
/* Enums (database/schema.sql CHECK constraints)                       */
/* ------------------------------------------------------------------ */

export type UserRole = "admin" | "manager" | "sales" | "production" | "inventory" | "accounts"

export type OrderStatus = "draft" | "confirmed" | "in_production" | "completed" | "cancelled"
export type DressStatus = "pending" | "in_production" | "completed" | "cancelled"
export type SizingType = "standard" | "custom"
export type PaymentMethod = "cash" | "bank_transfer" | "card" | "other"

/** Derived by view v_order_payment_summary. */
export type PaymentStatus = "unpaid" | "partially_paid" | "paid" | "overpaid" | "no_amount_due"

export type StageStatus = "pending" | "in_progress" | "completed" | "failed" | "cancelled"
export type AssignmentStatus = "assigned" | "in_progress" | "completed" | "cancelled"
export type CompensationType = "wage" | "piece_rate"
export type AttendanceStatus = "present" | "absent" | "leave" | "holiday"
export type PayrollStatus = "draft" | "approved" | "paid" | "cancelled"
export type InventoryTransactionType =
  | "opening_stock"
  | "purchase"
  | "consumption"
  | "production_return"
  | "supplier_return"
  | "wastage"
  | "adjustment_in"
  | "adjustment_out"
export type DeliveryMethod = "pickup" | "domestic" | "international"
export type DeliveryStatus = "pending" | "ready" | "dispatched" | "delivered" | "failed" | "cancelled"
export type AuditAction = "INSERT" | "UPDATE" | "DELETE"

/** Derived by view v_inventory_stock.stock_status. */
export type StockStatus = "negative_stock" | "out_of_stock" | "low_stock" | "in_stock"
/** Derived by view v_production_progress.production_health. */
export type ProductionHealth =
  | "cancelled"
  | "completed"
  | "overdue"
  | "stage_delayed"
  | "rework_required"
  | "not_scheduled"
  | "on_track"

/* ------------------------------------------------------------------ */
/* Auth  —  POST /api/auth/login, GET /api/auth/me                     */
/* ------------------------------------------------------------------ */

export type AuthUser = { userId: number; fullName: string; email: string; role: UserRole }
/** POST /auth/login -> data. The token is a JWT valid for 8 hours. */
export type LoginResult = { token: string; user: AuthUser }
/** Email max 255 chars; password max 72 BYTES (bcrypt limit). */
export type LoginInput = { email: string; password: string }

/* ------------------------------------------------------------------ */
/* Customers  —  /api/customers   (responses are WRAPPED: data.customers)
/* ------------------------------------------------------------------ */

export type Customer = {
  customerId: number
  fullName: string
  phone: string
  email: string | null
  address: string | null
  orderCount: number
}
/** fullName 2-100 chars, phone 1-20 chars. Send email "" or null to clear it. */
export type CustomerInput = {
  fullName: string
  phone: string
  email?: string | null
  address?: string | null
}
/** GET /customers?q=&limit=&offset= ; q searches name, phone and email. */
export type CustomerQuery = PageQuery & { q?: string }

/* ------------------------------------------------------------------ */
/* Wearers + body measurements  —  /api/wearers  (WRAPPED: data.wearers)
/* A wearer is NOT linked to a customer in the schema.                 */
/* ------------------------------------------------------------------ */

export type Wearer = {
  wearerId: number
  fullName: string
  notes: string | null
  measurementCount: number
  latestMeasurementDate: ApiDate | null
}
export type WearerInput = { fullName: string; notes?: string | null }

/** UNIT IS NOT DEFINED in the schema. Sample data implies inches; confirm with the team. */
export type Measurement = {
  measurementId: number
  wearerId: number
  measurementDate: ApiDate
  chest: number | null
  waist: number | null
  hip: number | null
  shoulder: number | null
  sleeveLength: number | null
  shirtLength: number | null
  notes: string | null
}
/**
 * POST /wearers/:id/measurements. At least one of the six measurements is required.
 * Each must be > 0 and <= 9999.99. measurementDate defaults to today on the server.
 */
export type MeasurementInput = {
  measurementDate?: IsoDateInput
  chest?: number | null
  waist?: number | null
  hip?: number | null
  shoulder?: number | null
  sleeveLength?: number | null
  shirtLength?: number | null
  notes?: string | null
}

/* ------------------------------------------------------------------ */
/* Catalogue  —  /api/collections, /api/articles, /api/size-charts     */
/* Responses are NOT wrapped: data is the record or array itself.      */
/* ------------------------------------------------------------------ */

export type Collection = {
  collectionId: number
  collectionName: string
  launchDate: ApiDate | null
  description: string | null
  articleCount: number
}
/** collectionName 1-150 chars and UNIQUE. */
export type CollectionInput = {
  collectionName: string
  launchDate?: IsoDateInput | null
  description?: string | null
}

export type Article = {
  articleId: number
  collectionId: number
  collectionName: string
  sizeChartId: number
  chartName: string
  articleName: string
  sku: string
  description: string | null
  basePrice: number | null
  isActive: boolean
}
/** sku 1-50 chars and UNIQUE. basePrice >= 0. */
export type ArticleInput = {
  collectionId: number
  sizeChartId: number
  articleName: string
  sku: string
  description?: string | null
  basePrice?: number | null
  isActive?: boolean
}
/** GET /articles?q=&collectionId=&sizeChartId=&active=true|false */
export type ArticleQuery = PageQuery & {
  q?: string
  collectionId?: number
  sizeChartId?: number
  active?: "true" | "false"
}

export type SizeChart = {
  sizeChartId: number
  chartName: string
  isStandard: boolean
  isActive: boolean
  createdAt: ApiTimestamp
  sizeCount: number
}
/**
 * One row of a chart. `measurements` is free-form JSONB keyed by measurement name.
 * Use the same keys as Measurement (chest, waist, hip, shoulder, sleeveLength,
 * shirtLength) so a chart size can be copied into a garment measurement as-is.
 */
export type SizeChartSize = {
  sizeChartSizeId: number
  sizeChartId: number
  sizeLabel: string
  measurements: Record<string, number>
}
/** GET /size-charts/:id only. The list endpoint does NOT include sizes. */
export type SizeChartDetail = SizeChart & { sizes: SizeChartSize[] }
export type SizeChartInput = { chartName: string; isStandard?: boolean }
/** PATCH /size-charts/:id accepts ONLY isActive. Charts cannot be renamed. */
export type SizeChartUpdate = { isActive: boolean }
/** POST /size-charts/:id/sizes and PUT /size-charts/:id/sizes/:sizeId. */
export type SizeChartSizeInput = { sizeLabel: string; measurements: Record<string, number> }

/* ------------------------------------------------------------------ */
/* Orders  —  /api/orders  (NOT wrapped)                               */
/* ------------------------------------------------------------------ */

export type Order = {
  orderId: number
  customerId: number
  customerName: string
  orderDate: ApiTimestamp
  orderStatus: OrderStatus
  requiredDate: ApiDate | null
  notes: string | null
  createdAt: ApiTimestamp
  /** From view v_order_payment_summary. */
  dressTotal: number
  deliveryTotal: number
  orderTotal: number
  totalPaid: number
  outstandingBalance: number
  paymentStatus: PaymentStatus
}
export type OrderDetail = Order & { dresses: OrderDress[]; payments: OrderPayment[] }
/** POST /orders. New orders are always created as "draft" (a trigger enforces it). */
export type OrderInput = {
  customerId: number
  requiredDate?: IsoDateInput | null
  notes?: string | null
}
/** GET /orders?customerId=&status=  (there is NO free-text search param). */
export type OrderQuery = PageQuery & { customerId?: number; status?: OrderStatus }

/** A dress as embedded in GET /orders/:id (no orderId field on this shape). */
export type OrderDress = {
  dressId: number
  wearerId: number
  wearerName: string
  articleId: number | null
  sizeChartSizeId: number | null
  measurementId: number | null
  dressName: string
  sizingType: SizingType
  agreedPrice: number
  requiredDate: ApiDate | null
  designNotes: string | null
  dressStatus: DressStatus
  sizeLabel: string | null
  /** False until recorded (custom) or copied from the chart on confirmation (standard). */
  hasGarmentMeasurement: boolean
}
/** A payment as embedded in GET /orders/:id (no orderId field on this shape). */
export type OrderPayment = {
  paymentId: number
  amount: number
  paymentDate: ApiTimestamp
  paymentMethod: PaymentMethod
  transactionReference: string | null
  notes: string | null
}

/* ------------------------------------------------------------------ */
/* Dresses  —  /api/dresses  (NOT wrapped)                             */
/* ------------------------------------------------------------------ */

export type Dress = Omit<OrderDress, "sizeLabel" | "hasGarmentMeasurement"> & { orderId: number }
export type GarmentMeasurement = {
  sizeLabel: string | null
  sourceChartName: string | null
  measurements: Record<string, number>
  notes: string | null
  recordedAt: ApiTimestamp
}
/** GET /dresses/:id. garmentMeasurement is null until one is recorded. */
export type DressDetail = Dress & { garmentMeasurement: GarmentMeasurement | null }
/**
 * POST /dresses. Rules enforced by the validator:
 *   sizingType "standard" REQUIRES sizeChartSizeId.
 *   sizingType "custom" must NOT send sizeChartSizeId.
 * agreedPrice >= 0. dressName 1-150 chars.
 */
export type DressInput = {
  orderId: number
  wearerId: number
  articleId?: number | null
  sizeChartSizeId?: number | null
  measurementId?: number | null
  dressName: string
  sizingType: SizingType
  agreedPrice: number
  requiredDate?: IsoDateInput | null
  designNotes?: string | null
  /** Custom sizing only. Saved with the dress in one transaction. */
  garmentMeasurements?: Record<string, number> | null
  garmentNotes?: string | null
}
export type DressQuery = PageQuery & { orderId?: number; wearerId?: number; status?: DressStatus }

/* ------------------------------------------------------------------ */
/* Payments  —  /api/payments  (NOT wrapped)                           */
/* ------------------------------------------------------------------ */

export type Payment = OrderPayment & { orderId: number }
/** POST /payments. amount > 0. paymentDate is set by the server: do not send it. */
export type PaymentInput = {
  orderId: number
  amount: number
  paymentMethod: PaymentMethod
  transactionReference?: string | null
  notes?: string | null
}
export type PaymentQuery = PageQuery & { orderId?: number }

/* ------------------------------------------------------------------ */
/* Employees, attendance and payroll                                   */
/* ------------------------------------------------------------------ */

export type Employee = {
  employeeId: number
  fullName: string
  phone: string | null
  address: string | null
  jobTitle: string
  compensationType: CompensationType
  hireDate: ApiDate
  isActive: boolean
  notes: string | null
}

/** weeklyWage is required for wage employees and not allowed for piece rate. */
export type EmployeeInput = {
  fullName: string
  phone: string | null
  address: string | null
  jobTitle: string
  compensationType: CompensationType
  hireDate?: IsoDateInput
  notes: string | null
  weeklyWage?: number
  overtimeHourlyRate?: number
}

export type EmployeeUpdate = Omit<EmployeeInput, "compensationType" | "hireDate" | "weeklyWage" | "overtimeHourlyRate"> & {
  isActive: boolean
}

export type EmployeeCompensation = {
  compensationId: number
  employeeId: number
  weeklyWage: number
  overtimeHourlyRate: number
  effectiveFrom: ApiDate
  effectiveTo: ApiDate | null
  notes: string | null
}

export type CompensationInput = {
  weeklyWage: number
  overtimeHourlyRate: number
  effectiveFrom: IsoDateInput
  notes: string | null
}

/** View v_employee_attendance_summary. Overtime is time after 20:00. */
export type AttendanceRecord = {
  attendanceId: number
  employeeId: number
  fullName: string
  jobTitle: string
  attendanceDate: ApiDate
  attendanceStatus: AttendanceStatus
  checkIn: ApiTimestamp | null
  checkOut: ApiTimestamp | null
  totalHours: number | null
  regularHours: number | null
  overtimeHours: number | null
  recordStatus: "incomplete" | "recorded"
  notes: string | null
}

export type AttendanceUpdate = {
  status: AttendanceStatus
  checkIn: ApiTimestamp | null
  checkOut: ApiTimestamp | null
  notes: string | null
}

export type AttendanceInput = AttendanceUpdate & { employeeId: number; attendanceDate: IsoDateInput }

/** View v_payroll_summary. */
export type Payroll = {
  payrollId: number
  employeeId: number
  employeeName: string
  jobTitle: string
  compensationType: CompensationType
  periodStart: ApiDate
  periodEnd: ApiDate
  regularWages: number
  overtimeEarnings: number
  pieceEarnings: number
  grossEarnings: number
  deductions: number
  netPayable: number
  payrollStatus: PayrollStatus
  paidAt: ApiTimestamp | null
  notes: string | null
}

export type PayrollSummary = {
  draftCount: number
  approvedCount: number
  paidCount: number
  pendingApprovalTotal: number
  outstandingTotal: number
  paidTotal: number
}

export type PayrollPeriod = { periodStart: IsoDateInput; periodEnd: IsoDateInput }
export type PayrollInput = PayrollPeriod & { employeeId: number; deductions: number; notes: string | null }

/* ------------------------------------------------------------------ */
/* Inventory                                                           */
/* ------------------------------------------------------------------ */

/** View v_inventory_stock. Stock is the sum of the transactions. */
export type Material = {
  materialId: number
  materialCode: string
  materialName: string
  category: string
  colour: string | null
  unitOfMeasure: string
  reorderLevel: number
  isActive: boolean
  availableStock: number
  stockStatus: StockStatus
  quantityBelowThreshold: number
}
export type MaterialDetail = Material & { description: string | null }

/** materialCode cannot change after creation. */
export type MaterialInput = {
  materialName: string
  materialCode: string
  category: string
  colour: string | null
  unitOfMeasure: string
  reorderLevel: number
  description: string | null
}

/** quantity is ALWAYS positive; the direction comes from transactionType. */
export type InventoryTransaction = {
  transactionId: number
  materialId: number
  materialName: string
  supplierId: number | null
  supplierName: string | null
  dressId: number | null
  dressName: string | null
  transactionType: InventoryTransactionType
  quantity: number
  unitCost: number | null
  transactionDate: ApiTimestamp
  referenceNumber: string | null
  notes: string | null
}

export type InventoryTransactionInput = {
  materialId: number
  transactionType: InventoryTransactionType
  quantity: number
  supplierId: number | null
  dressId: number | null
  unitCost: number | null
  referenceNumber: string | null
  notes: string | null
}

export type Supplier = {
  supplierId: number
  supplierName: string
  contactPerson: string | null
  phone: string | null
  email: string | null
  address: string | null
  notes: string | null
  isActive: boolean
}
export type SupplierInput = Omit<Supplier, "supplierId" | "isActive">

/* ------------------------------------------------------------------ */
/* Production                                                          */
/* ------------------------------------------------------------------ */

/** Stage catalogue (table production_stage). */
export type ProductionStage = {
  stageId: number
  stageName: string
  description: string | null
  displayOrder: number
  expectedDurationHours: number | null
  isActive: boolean
}

/** View v_production_progress. */
export type DressProgress = {
  dressId: number
  orderId: number
  orderStatus: OrderStatus
  dressName: string
  dressStatus: DressStatus
  customerId: number
  customerName: string
  wearerName: string
  /** The dress's own required date, falling back to the order's. */
  requiredDate: ApiDate | null
  totalStages: number
  completedStages: number
  pendingStages: number
  activeStages: number
  failedStages: number
  overdueStages: number
  /** 0-100. */
  progressPercentage: number
  productionHealth: ProductionHealth
}

/**
 * One stage of ONE dress (table dress_production_stage). Its id is
 * dressStageId; do not confuse it with the catalogue's stageId.
 * A failed stage is retried by adding a new row; resolvedByStageId links it.
 */
export type DressStage = {
  dressStageId: number
  dressId: number
  stageId: number
  stageName: string
  stageStatus: StageStatus
  scheduledStart: ApiTimestamp | null
  dueAt: ApiTimestamp | null
  startedAt: ApiTimestamp | null
  completedAt: ApiTimestamp | null
  resolvedByStageId: number | null
  notes: string | null
}

export type DressProduction = DressProgress & {
  stages: (DressStage & { assigneeNames: string | null; isRetry: boolean })[]
  /** View v_dress_material_cost. Null while any transaction has no unit cost. */
  materialCost: { totalMaterialCost: number | null; costingStatus: "not_recorded" | "incomplete" | "recorded" }
  /** View v_dress_labour_cost. */
  labourCost: { totalLabourHours: number; committedPieceCost: number }
}

export type DressStageDetail = DressStage & {
  dressName: string
  dressStatus: DressStatus
  orderId: number
  /** The unresolved failed attempt that completing this stage will resolve. */
  resolvesStageId: number | null
  /** A later attempt at the same stage, if one is scheduled. */
  retryStageId: number | null
  assignments: ProductionAssignment[]
}

export type ScheduledStageInput = {
  stageId: number
  scheduledStart?: ApiTimestamp | null
  dueAt?: ApiTimestamp | null
  notes?: string | null
}

export type ProductionAssignment = {
  assignmentId: number
  dressStageId: number
  employeeId: number
  employeeName: string
  compensationType: CompensationType
  agreedPiecePayment: number | null
  assignmentStatus: AssignmentStatus
  assignedAt: ApiTimestamp
  completedAt: ApiTimestamp | null
  notes: string | null
  stageName: string
  stageStatus: StageStatus
  dressId: number
  dressName: string
}

/** endedAt and minutes are null while the session is open. */
export type WorkSession = {
  sessionId: number
  startedAt: ApiTimestamp
  endedAt: ApiTimestamp | null
  minutes: number | null
}
export type AssignmentDetail = ProductionAssignment & { sessions: WorkSession[] }

/** The pay type is taken from the employee. Piece rate needs a payment; wage must not have one. */
export type AssignmentInput = { employeeId: number; agreedPiecePayment: number | null; notes: string | null }

/* ------------------------------------------------------------------ */
/* Deliveries                                                          */
/* ------------------------------------------------------------------ */

/** View v_delivery_summary. */
export type Delivery = {
  deliveryId: number
  orderId: number
  customerName: string
  deliveryMethod: DeliveryMethod
  recipientName: string
  recipientPhone: string | null
  deliveryAddress: string | null
  courierName: string | null
  trackingNumber: string | null
  /** Charged to the customer; counts toward the order total. */
  deliveryCharge: number
  /** Paid by the studio to the courier. */
  courierCost: number | null
  scheduledDate: ApiDate | null
  dispatchedAt: ApiTimestamp | null
  deliveredAt: ApiTimestamp | null
  deliveryStatus: DeliveryStatus
  deliveryHealth: string
  allDressesReady: boolean
  totalDresses: number
  notes: string | null
}
export type DeliveryItem = { dressId: number; dressName: string; dressStatus: DressStatus; agreedPrice: number }
export type DeliveryDetail = Delivery & { items: DeliveryItem[] }

export type DeliveryInput = {
  orderId: number
  deliveryMethod: DeliveryMethod
  recipientName: string
  recipientPhone: string | null
  deliveryAddress: string | null
  deliveryCharge: number
  scheduledDate: IsoDateInput | null
  dressIds: number[]
  notes: string | null
}

export type DeliveryStatusInput = {
  status: Exclude<DeliveryStatus, "pending">
  courierName?: string | null
  trackingNumber?: string | null
  deliveryAddress?: string | null
  courierCost?: number | null
  notes?: string | null
}

/* ------------------------------------------------------------------ */
/* Administration and reports                                          */
/* ------------------------------------------------------------------ */

export type AppUser = AuthUser & {
  employeeId: number | null
  isActive: boolean
  lastLoginAt: ApiTimestamp | null
}

export type AppUserInput = {
  fullName: string
  email: string
  role: UserRole
  employeeId: number | null
  isActive: boolean
  /** Required on creation; null keeps the current password on edit. */
  password: string | null
}

/** Written by the trg_audit_* triggers. */
export type AuditRecord = {
  auditId: number
  userId: number | null
  userName: string | null
  tableName: string
  /** Primary key of the changed row, e.g. { "order_id": 3 }. */
  recordId: Record<string, number>
  action: AuditAction
  oldData: Record<string, unknown> | null
  newData: Record<string, unknown> | null
  changedAt: ApiTimestamp
}

/** View v_studio_dashboard: one row of figures (only those shown are listed). */
export type Dashboard = {
  activeOrders: number
  draftOrders: number
  dressesInProduction: number
  delayedDresses: number
  outstandingCustomerPayments: number
  lowStockMaterials: number
  outOfStockMaterials: number
  employeesCurrentlyWorking: number
  readyForPickup: number
  readyForDispatch: number
  deliveriesInTransit: number
}

export type FinancialOverview = {
  customerPaymentsReceived: number
  customerOutstanding: number
  recordedMaterialCost: number
  recordedLabourHours: number
  payrollPaid: number
  payrollOutstanding: number
}

/** A row of any report view, keyed by camelCased column name. */
export type ReportRow = Record<string, string | number | boolean | null>
