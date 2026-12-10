/**
 * One typed function per backend endpoint. Every function throws ApiError
 * (services/api.ts) with a readable message, often straight from a trigger.
 */
import { api, setToken, unwrap } from "@/services/api"
import type {
  ApiSuccess, AppUser, AppUserInput, Article, ArticleInput, ArticleQuery, AssignmentDetail, AssignmentInput,
  AttendanceInput, AttendanceRecord, AttendanceUpdate, AuditRecord, AuthUser, Collection,
  CollectionInput, CompensationInput, Customer, CustomerInput, Dashboard, Delivery, DeliveryDetail,
  DeliveryInput, DeliveryStatusInput, Dress, DressInput, DressProduction, DressProgress, DressQuery,
  DressStageDetail, Employee, EmployeeCompensation, EmployeeInput, EmployeeUpdate, FinancialOverview,
  InventoryTransaction, InventoryTransactionInput, LoginInput, LoginResult, Material, MaterialDetail,
  MaterialInput, Measurement, MeasurementInput, Order, OrderDetail, OrderInput, OrderQuery, Payment,
  PaymentInput, Payroll, PayrollInput, PayrollPeriod, PayrollStatus, PayrollSummary, ProductionAssignment,
  ProductionStage, ReportRow, ScheduledStageInput, SizeChart, SizeChartDetail, SizeChartInput, SizeChartSize,
  SizeChartSizeInput, Supplier, SupplierInput, Wearer, WearerInput,
} from "@/services/types"

const get = async <T>(url: string, params?: object) => unwrap(await api.get<ApiSuccess<T>>(url, { params }))
const post = async <T>(url: string, body?: object) => unwrap(await api.post<ApiSuccess<T>>(url, body))
const put = async <T>(url: string, body: object) => unwrap(await api.put<ApiSuccess<T>>(url, body))
const patch = async <T>(url: string, body: object) => unwrap(await api.patch<ApiSuccess<T>>(url, body))
const remove = async (url: string) => void (await api.delete(url))

/** Tables search and filter in the browser, so load the whole register. */
const ALL = { limit: 500 }

export const authApi = {
  /** Also stores the token, so every later request is authenticated. */
  async login(input: LoginInput) {
    const result = await post<LoginResult>("/auth/login", input)
    setToken(result.token)
    return result
  },
  me: async () => (await get<{ user: AuthUser }>("/auth/me")).user,
}

export const customersApi = {
  list: async () => (await get<{ customers: Customer[] }>("/customers", ALL)).customers,
  get: async (id: number) => (await get<{ customer: Customer }>(`/customers/${id}`)).customer,
  create: async (input: CustomerInput) => (await post<{ customer: Customer }>("/customers", input)).customer,
  update: async (id: number, input: CustomerInput) =>
    (await patch<{ customer: Customer }>(`/customers/${id}`, input)).customer,
  remove: (id: number) => remove(`/customers/${id}`),
}

export const wearersApi = {
  list: async () => (await get<{ wearers: Wearer[] }>("/wearers", ALL)).wearers,
  get: async (id: number) => (await get<{ wearer: Wearer }>(`/wearers/${id}`)).wearer,
  create: async (input: WearerInput) => (await post<{ wearer: Wearer }>("/wearers", input)).wearer,
  update: async (id: number, input: WearerInput) => (await patch<{ wearer: Wearer }>(`/wearers/${id}`, input)).wearer,
  /** Newest first. */
  measurements: async (id: number) =>
    (await get<{ measurements: Measurement[] }>(`/wearers/${id}/measurements`)).measurements,
  addMeasurement: async (id: number, input: MeasurementInput) =>
    (await post<{ measurement: Measurement }>(`/wearers/${id}/measurements`, input)).measurement,
}

export const collectionsApi = {
  list: () => get<Collection[]>("/collections", ALL),
  get: (id: number) => get<Collection>(`/collections/${id}`),
  create: (input: CollectionInput) => post<Collection>("/collections", input),
  update: (id: number, input: CollectionInput) => patch<Collection>(`/collections/${id}`, input),
  remove: (id: number) => remove(`/collections/${id}`),
}

export const articlesApi = {
  list: (query: ArticleQuery = {}) => get<Article[]>("/articles", { ...ALL, ...query }),
  get: (id: number) => get<Article>(`/articles/${id}`),
  create: (input: ArticleInput) => post<Article>("/articles", input),
  update: (id: number, input: ArticleInput) => patch<Article>(`/articles/${id}`, input),
  remove: (id: number) => remove(`/articles/${id}`),
}

export const sizeChartsApi = {
  /** Charts only; sizes come from get(). The standard chart sorts first. */
  list: () => get<SizeChart[]>("/size-charts", ALL),
  get: (id: number) => get<SizeChartDetail>(`/size-charts/${id}`),
  create: (input: SizeChartInput) => post<SizeChart>("/size-charts", input),
  setActive: (id: number, isActive: boolean) => patch<SizeChart>(`/size-charts/${id}`, { isActive }),
  addSize: (id: number, input: SizeChartSizeInput) => post<SizeChartSize>(`/size-charts/${id}/sizes`, input),
  updateSize: (id: number, sizeId: number, input: SizeChartSizeInput) =>
    put<SizeChartSize>(`/size-charts/${id}/sizes/${sizeId}`, input),
  removeSize: (id: number, sizeId: number) => remove(`/size-charts/${id}/sizes/${sizeId}`),
}

export const ordersApi = {
  list: (query: OrderQuery = {}) => get<Order[]>("/orders", { ...ALL, ...query }),
  get: (id: number) => get<OrderDetail>(`/orders/${id}`),
  /** New orders are always drafts; dresses attach to the returned orderId. */
  create: (input: OrderInput) => post<Order>("/orders", input),
  /** sp_confirm_order */
  confirm: (id: number) => post<OrderDetail>(`/orders/${id}/confirm`),
  /** sp_cancel_order */
  cancel: (id: number, reason: string) => post<OrderDetail>(`/orders/${id}/cancel`, { reason }),
}

export const dressesApi = {
  list: (query: DressQuery = {}) => get<Dress[]>("/dresses", { ...ALL, ...query }),
  create: (input: DressInput) => post<Dress>("/dresses", input),
  /** Draft orders only; the database refuses afterwards. */
  remove: (id: number) => remove(`/dresses/${id}`),
}

export const paymentsApi = {
  create: (input: PaymentInput) => post<Payment>("/payments", input),
}

export const productionApi = {
  board: () => get<DressProgress[]>("/production/board"),
  stageCatalogue: () => get<ProductionStage[]>("/production/stages"),
  dress: (dressId: number) => get<DressProduction>(`/dresses/${dressId}/production`),
  schedule: (dressId: number, stages: ScheduledStageInput[]) =>
    post<unknown>(`/dresses/${dressId}/production/stages`, { stages }),
  /** sp_start_production */
  start: (dressId: number) => post<DressProduction>(`/dresses/${dressId}/start-production`),
  stage: (dressStageId: number) => get<DressStageDetail>(`/production/dress-stages/${dressStageId}`),
  setStageStatus: (dressStageId: number, status: "in_progress" | "failed" | "cancelled", notes?: string) =>
    patch<DressStageDetail>(`/production/dress-stages/${dressStageId}/status`, { status, notes }),
  /** sp_complete_production_stage */
  completeStage: (dressStageId: number, resolvesStageId: number | null) =>
    post<DressStageDetail>(`/production/dress-stages/${dressStageId}/complete`, { resolvesStageId }),
  assign: (dressStageId: number, input: AssignmentInput) =>
    post<AssignmentDetail>(`/production/dress-stages/${dressStageId}/assignments`, input),
  assignments: (employeeId: number) => get<ProductionAssignment[]>("/production/assignments", { employeeId }),
  assignment: (id: number) => get<AssignmentDetail>(`/production/assignments/${id}`),
  setAssignmentStatus: (id: number, status: "completed" | "cancelled") =>
    patch<AssignmentDetail>(`/production/assignments/${id}/status`, { status }),
  startSession: (assignmentId: number) => post<AssignmentDetail>(`/production/assignments/${assignmentId}/sessions`),
  endSession: (assignmentId: number) => post<AssignmentDetail>(`/production/assignments/${assignmentId}/sessions/end`),
}

export const employeesApi = {
  list: () => get<Employee[]>("/employees"),
  get: (id: number) => get<Employee>(`/employees/${id}`),
  create: (input: EmployeeInput) => post<Employee>("/employees", input),
  update: (id: number, input: EmployeeUpdate) => patch<Employee>(`/employees/${id}`, input),
  compensation: (id: number) => get<EmployeeCompensation[]>(`/employees/${id}/compensation`),
  addCompensation: (id: number, input: CompensationInput) =>
    post<EmployeeCompensation>(`/employees/${id}/compensation`, input),
}

export const attendanceApi = {
  list: (query: { employeeId?: number; dateFrom?: string; dateTo?: string }) =>
    get<AttendanceRecord[]>("/attendance/summary", query),
  get: (id: number) => get<AttendanceRecord>(`/attendance/${id}`),
  create: (input: AttendanceInput) => post<unknown>("/attendance", input),
  update: (id: number, input: AttendanceUpdate) => patch<unknown>(`/attendance/${id}`, input),
}

export const payrollApi = {
  list: (query: { employeeId?: number } = {}) => get<Payroll[]>("/payroll", { ...ALL, ...query }),
  summary: () => get<PayrollSummary>("/payroll/summary"),
  get: (id: number) => get<Payroll>(`/payroll/${id}`),
  /** sp_generate_weekly_payroll */
  generate: (input: PayrollInput) => post<Payroll>("/payroll/generate", input),
  /** sp_generate_all_weekly_payroll */
  generateAll: (input: PayrollPeriod) => post<Payroll[]>("/payroll/generate-all", input),
  /** sp_update_payroll_status */
  setStatus: (id: number, status: Exclude<PayrollStatus, "draft">, notes?: string) =>
    patch<Payroll>(`/payroll/${id}/status`, { status, notes }),
}

export const inventoryApi = {
  materials: () => get<Material[]>("/inventory/materials"),
  material: (id: number) => get<MaterialDetail>(`/inventory/materials/${id}`),
  createMaterial: (input: MaterialInput) => post<Material>("/inventory/materials", input),
  updateMaterial: (id: number, input: Omit<MaterialInput, "materialCode"> & { isActive: boolean }) =>
    patch<Material>(`/inventory/materials/${id}`, input),
  removeMaterial: (id: number) => remove(`/inventory/materials/${id}`),
  transactions: (query: { materialId?: number; supplierId?: number }) =>
    get<InventoryTransaction[]>("/inventory/transactions", { ...ALL, ...query }),
  /** sp_record_inventory_transaction */
  record: (input: InventoryTransactionInput) => post<InventoryTransaction>("/inventory/transactions", input),
  suppliers: () => get<Supplier[]>("/inventory/suppliers"),
  supplier: (id: number) => get<Supplier>(`/inventory/suppliers/${id}`),
  createSupplier: (input: SupplierInput) => post<Supplier>("/inventory/suppliers", input),
  updateSupplier: (id: number, input: SupplierInput & { isActive: boolean }) =>
    patch<Supplier>(`/inventory/suppliers/${id}`, input),
  removeSupplier: (id: number) => remove(`/inventory/suppliers/${id}`),
}

export const deliveriesApi = {
  list: () => get<Delivery[]>("/deliveries", ALL),
  get: (id: number) => get<DeliveryDetail>(`/deliveries/${id}`),
  create: (input: DeliveryInput) => post<DeliveryDetail>("/deliveries", input),
  setStatus: (id: number, input: DeliveryStatusInput) => patch<DeliveryDetail>(`/deliveries/${id}/status`, input),
  removeItem: (id: number, dressId: number) => remove(`/deliveries/${id}/items/${dressId}`),
}

export const reportsApi = {
  dashboard: () => get<Dashboard>("/reports/dashboard"),
  financialOverview: () => get<FinancialOverview>("/reports/financial-overview"),
  rows: (path: string) => get<ReportRow[]>(`/reports/${path}`, ALL),
}

export const adminApi = {
  users: () => get<AppUser[]>("/admin/users"),
  user: (id: number) => get<AppUser>(`/admin/users/${id}`),
  createUser: (input: AppUserInput) => post<AppUser>("/admin/users", input),
  updateUser: (id: number, input: AppUserInput) => put<AppUser>(`/admin/users/${id}`, input),
  auditLog: () => get<AuditRecord[]>("/admin/audit-log", ALL),
}
