/**
 * API CONTRACT — response and request shapes for the Express backend.
 *
 * Source of truth: fashion-studio-workflow-management, branch feature/backend-api
 *   - backend/src/services/*.service.ts   (the format* functions = response shapes)
 *   - backend/src/validators/*.ts         (request bodies and query params)
 *   - database/schema.sql                 (CHECK constraints = enum values)
 *
 * Conventions the backend follows:
 *   - JSON keys are camelCase (services map snake_case columns before responding).
 *   - IDs are positive integers, never strings like "ORD-001". Display refs such
 *     as "ORD-001" are produced on the frontend by formatOrderRef() in lib/format.
 *   - Money (NUMERIC) is converted to a JS number by the services that exist today.
 *
 * DATES — read this before rendering any date:
 *   ApiDate      = a Postgres DATE column. node-postgres turns DATE into a JS Date at
 *                  local midnight on the SERVER, so it arrives as a full timestamp,
 *                  e.g. 20 Nov 2026 arrives as "2026-11-19T19:00:00.000Z" when the
 *                  server runs in Karachi. Never slice(0, 10) it: that shows the 19th.
 *                  Always render through formatDate() in lib/format.
 *   ApiTimestamp = a TIMESTAMPTZ column. Arrives as a correct ISO instant.
 *   When SENDING a DATE field, send "YYYY-MM-DD" (the value of <input type="date">).
 *
 * Modules marked "NO ENDPOINT YET" have tables in schema.sql but no Express routes.
 * Their types are derived from the schema using the same camelCase convention, so
 * whoever writes those endpoints should return exactly these shapes.
 */

/** DATE column. See the note above: render with formatDate(), never slice it. */
export type ApiDate = string
/** TIMESTAMPTZ column, ISO 8601. */
export type ApiTimestamp = string
/** Request value for a DATE column: "YYYY-MM-DD". */
export type IsoDateInput = string

/* ------------------------------------------------------------------ */
/* Envelope (backend/src/middleware/error-handler.ts + controllers)    */
/* ------------------------------------------------------------------ */

export type ApiSuccess<T> = { success: true; message?: string; data: T }

export type ApiFieldError = { field: string; message: string }

export type ApiFailure = {
  success: false
  message: string
  /** Present on 400 validation failures only. */
  errors?: ApiFieldError[]
}

/** Shared list query params. limit is 1-100 (default 20), offset >= 0. */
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

export type Wearer = { wearerId: number; fullName: string; notes: string | null }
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
}
/** collectionName 1-150 chars and UNIQUE (a duplicate currently returns a bare 500). */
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
/** POST /size-charts/:id/sizes. Existing sizes cannot be edited or deleted via the API. */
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
}
/**
 * The API returns NO total, paid or balance figures for an order, on the list
 * or the detail. Derive them with summariseOrder() in lib/format, which mirrors
 * the database view v_order_payment_summary.
 */
export type OrderDetail = Order & { dresses: OrderDress[]; payments: OrderPayment[] }
/** POST /orders. New orders are always created as "draft" (a trigger enforces it). */
export type OrderInput = {
  customerId: number
  requiredDate?: IsoDateInput | null
  notes?: string | null
}
/**
 * PATCH /orders/:id/status. Legal transitions (trigger fn_validate_order_status):
 *   draft -> confirmed | cancelled
 *   confirmed -> in_production | cancelled
 *   in_production -> completed
 * Confirming needs >= 1 non-cancelled dress AND a garment measurement on every one.
 * Anything else is rejected by the database, which currently reaches the client as
 * a bare 500 "Internal server error". Check canTransition() before calling.
 */
export type OrderStatusUpdate = { orderStatus: OrderStatus }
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

export type Dress = OrderDress & { orderId: number }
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
}
/**
 * POST /dresses/:id/measurements. One per dress (dress_id is the primary key),
 * and REQUIRED for every dress before the order can be confirmed.
 */
export type GarmentMeasurementInput = {
  sizeLabel?: string | null
  sourceChartName?: string | null
  measurements: Record<string, number>
  notes?: string | null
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
/* NO ENDPOINT YET — shapes derived from schema.sql                    */
/* ------------------------------------------------------------------ */

export type Employee = {
  employeeId: number
  fullName: string
  phone: string | null
  address: string | null
  /** Free text, VARCHAR(100). The editor's select list is a convenience only. */
  jobTitle: string
  compensationType: CompensationType
  hireDate: ApiDate
  isActive: boolean
  notes: string | null
}

/** Only one open agreement (effectiveTo null) per employee. weeklyWage > 0. */
export type EmployeeCompensation = {
  compensationId: number
  employeeId: number
  weeklyWage: number
  overtimeHourlyRate: number
  effectiveFrom: ApiDate
  effectiveTo: ApiDate | null
  notes: string | null
}

/**
 * checkIn / checkOut are TIMESTAMPTZ, not times of day: combine the date and
 * the <input type="time"> value with toApiTimestamp(). Rules: status "present"
 * requires checkIn; any other status requires BOTH to be null; checkOut > checkIn.
 */
export type AttendanceRecord = {
  attendanceId: number
  employeeId: number
  employeeName: string
  attendanceDate: ApiDate
  checkIn: ApiTimestamp | null
  checkOut: ApiTimestamp | null
  attendanceStatus: AttendanceStatus
  notes: string | null
}

/**
 * netPayable is a GENERATED column: regularWages + overtimeEarnings
 * + pieceEarnings - deductions. Never send it.
 * Period must be exactly 7 days and must have ended (Asia/Karachi).
 */
export type Payroll = {
  payrollId: number
  employeeId: number
  employeeName: string
  periodStart: ApiDate
  periodEnd: ApiDate
  regularWages: number
  overtimeEarnings: number
  pieceEarnings: number
  deductions: number
  netPayable: number
  payrollStatus: PayrollStatus
  paidAt: ApiTimestamp | null
  notes: string | null
}

export type Material = {
  materialId: number
  materialCode: string
  materialName: string
  category: string
  colour: string | null
  unitOfMeasure: string
  reorderLevel: number
  description: string | null
  isActive: boolean
}
/** From view v_inventory_stock (columns available_stock, stock_status, quantity_below_threshold). */
export type MaterialStock = Material & {
  availableStock: number
  stockStatus: StockStatus
  quantityBelowThreshold: number
}

/**
 * quantity is ALWAYS positive; the direction comes from transactionType.
 * supplierId is required for purchase / supplier_return and forbidden otherwise.
 * dressId is required for consumption / production_return, optional for wastage,
 * forbidden otherwise. unitCost is required for purchase.
 * Write through procedure sp_record_inventory_transaction.
 */
export type InventoryTransaction = {
  transactionId: number
  materialId: number
  supplierId: number | null
  dressId: number | null
  transactionType: InventoryTransactionType
  quantity: number
  unitCost: number | null
  transactionDate: ApiTimestamp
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

/** Pickup deliveries cannot have courier, tracking or dispatch details. */
export type Delivery = {
  deliveryId: number
  orderId: number
  deliveryMethod: DeliveryMethod
  recipientName: string
  recipientPhone: string | null
  /** Required unless deliveryMethod is "pickup". */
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
  notes: string | null
}

/** Table app_user. There are no user-management endpoints yet, only login and /me. */
export type AppUser = AuthUser & {
  employeeId: number | null
  isActive: boolean
  lastLoginAt: ApiTimestamp | null
}

export type AuditRecord = {
  auditId: number
  userId: number | null
  userName: string | null
  tableName: string
  /** JSONB primary key of the changed row, e.g. { "order_id": 3 }. */
  recordId: Record<string, number>
  action: AuditAction
  changedAt: ApiTimestamp
}

/** Production stage catalogue (table production_stage), seeded by seed.sql. */
export type ProductionStage = {
  stageId: number
  stageName: string
  displayOrder: number
  expectedDurationHours: number | null
  isActive: boolean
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

/** agreedPiecePayment is required (> 0) for piece_rate and must be null for wage. */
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
}

/** Only one open session (endedAt null) per assignment. */
export type WorkSession = {
  sessionId: number
  assignmentId: number
  startedAt: ApiTimestamp
  endedAt: ApiTimestamp | null
}

/** From view v_production_progress (camelCased columns). */
export type DressProgress = {
  dressId: number
  orderId: number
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
