/**
 * One typed function per backend endpoint that exists today
 * (fashion-studio-workflow-management, feature/backend-api).
 *
 * HOW TO WIRE A SCREEN
 *   Each page imports sample data from services/mock/*. The mocks already have
 *   exactly the shape these functions return, so integrating a page means
 *   swapping the import for a query and nothing else. With React Query, which
 *   is already installed and provided in App.tsx:
 *
 *     const { data: customers = [], isLoading, error } = useQuery({
 *       queryKey: ["customers", search],
 *       queryFn: () => customersApi.list({ q: search }),
 *     })
 *
 *   and for writes:
 *
 *     const queryClient = useQueryClient()
 *     const save = useMutation({
 *       mutationFn: customersApi.create,
 *       onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customers"] }),
 *     })
 *
 *   Every function throws ApiError (services/api.ts) on failure, carrying a
 *   readable message and, for 400s, fieldErrors keyed by the API field name
 *   (the same `name` each FormCard field declares).
 *
 * WHAT IS NOT HERE: employees, attendance, payroll, production, inventory,
 * suppliers, deliveries, users and the audit log have tables in schema.sql but
 * no Express routes yet. Their screens stay on mock data until those exist;
 * services/types.ts describes the shapes those endpoints should return.
 *
 * These were written against the backend source, not a running server:
 * exercise each one once against a live API before relying on it.
 */
import { api, setToken, unwrap } from "@/services/api"
import type {
  Article,
  ArticleInput,
  ArticleQuery,
  AuthUser,
  Collection,
  CollectionInput,
  Customer,
  CustomerInput,
  CustomerQuery,
  Dress,
  DressDetail,
  DressInput,
  DressQuery,
  GarmentMeasurement,
  GarmentMeasurementInput,
  LoginInput,
  LoginResult,
  Measurement,
  MeasurementInput,
  Order,
  OrderDetail,
  OrderInput,
  OrderQuery,
  OrderStatusUpdate,
  PageQuery,
  Payment,
  PaymentInput,
  PaymentQuery,
  SizeChart,
  SizeChartDetail,
  SizeChartInput,
  SizeChartSize,
  SizeChartSizeInput,
  SizeChartUpdate,
  Wearer,
  WearerInput,
} from "@/services/types"

/* Auth — /api/auth ------------------------------------------------------ */

export const authApi = {
  /** Also stores the token, so every later request is authenticated. */
  async login(input: LoginInput): Promise<LoginResult> {
    const result = unwrap(await api.post<{ success: true; data: LoginResult }>("/auth/login", input))
    setToken(result.token)
    return result
  },
  /** The signed-in user. Use it to restore the session after a reload. */
  async me(): Promise<AuthUser> {
    return unwrap(await api.get<{ success: true; data: { user: AuthUser } }>("/auth/me")).user
  },
}

/* Customers — /api/customers  (WRAPPED: data.customer / data.customers) --- */

export const customersApi = {
  /** Only GET is open to every role; create/update need admin, manager or sales. */
  async list(query: CustomerQuery = {}): Promise<Customer[]> {
    return unwrap(await api.get<{ success: true; data: { customers: Customer[] } }>("/customers", { params: query })).customers
  },
  async get(customerId: number): Promise<Customer> {
    return unwrap(await api.get<{ success: true; data: { customer: Customer } }>(`/customers/${customerId}`)).customer
  },
  async create(input: CustomerInput): Promise<Customer> {
    return unwrap(await api.post<{ success: true; data: { customer: Customer } }>("/customers", input)).customer
  },
  /** PATCH: send only the fields that changed (at least one). */
  async update(customerId: number, input: Partial<CustomerInput>): Promise<Customer> {
    return unwrap(await api.patch<{ success: true; data: { customer: Customer } }>(`/customers/${customerId}`, input)).customer
  },
}

/* Wearers — /api/wearers  (WRAPPED: data.wearer / data.wearers / data.measurement[s]) */

export const wearersApi = {
  /** q searches the wearer's name only. */
  async list(query: PageQuery & { q?: string } = {}): Promise<Wearer[]> {
    return unwrap(await api.get<{ success: true; data: { wearers: Wearer[] } }>("/wearers", { params: query })).wearers
  },
  async get(wearerId: number): Promise<Wearer> {
    return unwrap(await api.get<{ success: true; data: { wearer: Wearer } }>(`/wearers/${wearerId}`)).wearer
  },
  async create(input: WearerInput): Promise<Wearer> {
    return unwrap(await api.post<{ success: true; data: { wearer: Wearer } }>("/wearers", input)).wearer
  },
  async update(wearerId: number, input: Partial<WearerInput>): Promise<Wearer> {
    return unwrap(await api.patch<{ success: true; data: { wearer: Wearer } }>(`/wearers/${wearerId}`, input)).wearer
  },
  /** Newest first. Needs admin, manager, sales or production. */
  async measurements(wearerId: number): Promise<Measurement[]> {
    return unwrap(
      await api.get<{ success: true; data: { measurements: Measurement[] } }>(`/wearers/${wearerId}/measurements`),
    ).measurements
  },
  async addMeasurement(wearerId: number, input: MeasurementInput): Promise<Measurement> {
    return unwrap(
      await api.post<{ success: true; data: { measurement: Measurement } }>(`/wearers/${wearerId}/measurements`, input),
    ).measurement
  },
}

/* Catalogue — collections, articles, size charts  (NOT wrapped) ---------- */

export const collectionsApi = {
  async list(query: PageQuery & { q?: string } = {}): Promise<Collection[]> {
    return unwrap(await api.get<{ success: true; data: Collection[] }>("/collections", { params: query }))
  },
  async get(collectionId: number): Promise<Collection> {
    return unwrap(await api.get<{ success: true; data: Collection }>(`/collections/${collectionId}`))
  },
  async create(input: CollectionInput): Promise<Collection> {
    return unwrap(await api.post<{ success: true; data: Collection }>("/collections", input))
  },
  async update(collectionId: number, input: Partial<CollectionInput>): Promise<Collection> {
    return unwrap(await api.patch<{ success: true; data: Collection }>(`/collections/${collectionId}`, input))
  },
}

export const articlesApi = {
  /** Filter a collection's articles with { collectionId }. */
  async list(query: ArticleQuery = {}): Promise<Article[]> {
    return unwrap(await api.get<{ success: true; data: Article[] }>("/articles", { params: query }))
  },
  async get(articleId: number): Promise<Article> {
    return unwrap(await api.get<{ success: true; data: Article }>(`/articles/${articleId}`))
  },
  async create(input: ArticleInput): Promise<Article> {
    return unwrap(await api.post<{ success: true; data: Article }>("/articles", input))
  },
  async update(articleId: number, input: Partial<ArticleInput>): Promise<Article> {
    return unwrap(await api.patch<{ success: true; data: Article }>(`/articles/${articleId}`, input))
  },
}

export const sizeChartsApi = {
  /** Charts only. Sizes come from get(). Standard charts sort first. */
  async list(query: PageQuery & { q?: string; active?: "true" | "false" } = {}): Promise<SizeChart[]> {
    return unwrap(await api.get<{ success: true; data: SizeChart[] }>("/size-charts", { params: query }))
  },
  async get(sizeChartId: number): Promise<SizeChartDetail> {
    return unwrap(await api.get<{ success: true; data: SizeChartDetail }>(`/size-charts/${sizeChartId}`))
  },
  async create(input: SizeChartInput): Promise<SizeChart> {
    return unwrap(await api.post<{ success: true; data: SizeChart }>("/size-charts", input))
  },
  /** Only isActive can change, and only admin or manager may do it. */
  async setActive(sizeChartId: number, input: SizeChartUpdate): Promise<SizeChart> {
    return unwrap(await api.patch<{ success: true; data: SizeChart }>(`/size-charts/${sizeChartId}`, input))
  },
  /** Fails with 409 if the chart is inactive. */
  async addSize(sizeChartId: number, input: SizeChartSizeInput): Promise<SizeChartSize> {
    return unwrap(await api.post<{ success: true; data: SizeChartSize }>(`/size-charts/${sizeChartId}/sizes`, input))
  },
}

/* Orders — /api/orders  (NOT wrapped) ------------------------------------ */

export const ordersApi = {
  /** No totals in the result; see summariseOrder() in lib/format. */
  async list(query: OrderQuery = {}): Promise<Order[]> {
    return unwrap(await api.get<{ success: true; data: Order[] }>("/orders", { params: query }))
  },
  /** Includes dresses and payments. */
  async get(orderId: number): Promise<OrderDetail> {
    return unwrap(await api.get<{ success: true; data: OrderDetail }>(`/orders/${orderId}`))
  },
  /** Step 1 of order creation. Returns the new DRAFT order; dresses attach to its orderId. */
  async create(input: OrderInput): Promise<Order> {
    return unwrap(await api.post<{ success: true; data: Order }>("/orders", input))
  },
  /** Check canTransition() first: illegal changes come back as a bare 500. */
  async setStatus(orderId: number, input: OrderStatusUpdate): Promise<Order> {
    return unwrap(await api.patch<{ success: true; data: Order }>(`/orders/${orderId}/status`, input))
  },
}

/* Dresses — /api/dresses  (NOT wrapped) ---------------------------------- */

export const dressesApi = {
  async list(query: DressQuery = {}): Promise<Dress[]> {
    return unwrap(await api.get<{ success: true; data: Dress[] }>("/dresses", { params: query }))
  },
  async get(dressId: number): Promise<DressDetail> {
    return unwrap(await api.get<{ success: true; data: DressDetail }>(`/dresses/${dressId}`))
  },
  async create(input: DressInput): Promise<Dress> {
    return unwrap(await api.post<{ success: true; data: Dress }>("/dresses", input))
  },
  /** Required for every dress before its order can be confirmed. */
  async addGarmentMeasurement(dressId: number, input: GarmentMeasurementInput): Promise<GarmentMeasurement & { dressId: number }> {
    return unwrap(
      await api.post<{ success: true; data: GarmentMeasurement & { dressId: number } }>(`/dresses/${dressId}/measurements`, input),
    )
  },
}

/* Payments — /api/payments  (NOT wrapped) -------------------------------- */

export const paymentsApi = {
  async list(query: PaymentQuery = {}): Promise<Payment[]> {
    return unwrap(await api.get<{ success: true; data: Payment[] }>("/payments", { params: query }))
  },
  /** Allowed for admin, manager, sales and accounts. */
  async create(input: PaymentInput): Promise<Payment> {
    return unwrap(await api.post<{ success: true; data: Payment }>("/payments", input))
  },
}
