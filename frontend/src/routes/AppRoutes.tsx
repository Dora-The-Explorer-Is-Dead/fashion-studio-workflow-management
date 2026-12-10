/**
 * Every route param is an INTEGER database id (orderId, customerId,
 * articleId...), because that is what every backend lookup takes. Display
 * references like "ORD-001" are formatted from the id; never route on them.
 * Read a param with:  const orderId = Number(useParams().orderId)
 */
import { Navigate, Route, Routes } from "react-router-dom"

import { AppLayout } from "@/components/layout/AppLayout"
import NotFoundPage from "@/pages/NotFoundPage"
import DashboardPage from "@/pages/dashboard/DashboardPage"
import OrdersPage from "@/pages/orders/OrdersPage"
import CreateOrderPage from "@/pages/orders/CreateOrderPage"
import AddDressPage from "@/pages/orders/AddDressPage"
import ReviewOrderPage from "@/pages/orders/ReviewOrderPage"
import OrderDetailsPage from "@/pages/orders/OrderDetailsPage"
import RecordPaymentPage from "@/pages/orders/RecordPaymentPage"
import CustomersPage from "@/pages/customers/CustomersPage"
import CustomerProfilePage from "@/pages/customers/CustomerProfilePage"
import CustomerEditorPage from "@/pages/customers/CustomerEditorPage"
import WearerEditorPage from "@/pages/wearers/WearerEditorPage"
import WearersPage from "@/pages/wearers/WearersPage"
import WearerProfilePage from "@/pages/wearers/WearerProfilePage"
import NewMeasurementPage from "@/pages/wearers/NewMeasurementPage"
import CollectionEditorPage from "@/pages/catalogue/CollectionEditorPage"
import CataloguePage from "@/pages/catalogue/CataloguePage"
import CollectionDetailsPage from "@/pages/catalogue/CollectionDetailsPage"
import ArticleEditorPage from "@/pages/catalogue/ArticleEditorPage"
import NewChartPage from "@/pages/size-charts/NewChartPage"
import SizeChartsPage from "@/pages/size-charts/SizeChartsPage"
import ChartEditorPage from "@/pages/size-charts/ChartEditorPage"
import ProductionPage from "@/pages/production/ProductionPage"
import ScheduleStagesPage from "@/pages/production/ScheduleStagesPage"
import DressWorkflowPage from "@/pages/production/DressWorkflowPage"
import StageDetailsPage from "@/pages/production/StageDetailsPage"
import AssignEmployeePage from "@/pages/production/AssignEmployeePage"
import WorkSessionPage from "@/pages/production/WorkSessionPage"
import ReworkPage from "@/pages/production/ReworkPage"
import EmployeesPage from "@/pages/employees/EmployeesPage"
import EmployeeProfilePage from "@/pages/employees/EmployeeProfilePage"
import EmployeeEditorPage from "@/pages/employees/EmployeeEditorPage"
import CompensationPage from "@/pages/employees/CompensationPage"
import AttendancePage from "@/pages/attendance/AttendancePage"
import AttendanceEditorPage from "@/pages/attendance/AttendanceEditorPage"
import InventoryPage from "@/pages/inventory/InventoryPage"
import MaterialDetailsPage from "@/pages/inventory/MaterialDetailsPage"
import MaterialEditorPage from "@/pages/inventory/MaterialEditorPage"
import StockTransactionPage from "@/pages/inventory/StockTransactionPage"
import SuppliersPage from "@/pages/inventory/SuppliersPage"
import SupplierEditorPage from "@/pages/inventory/SupplierEditorPage"
import PayrollPage from "@/pages/payroll/PayrollPage"
import GeneratePayrollPage from "@/pages/payroll/GeneratePayrollPage"
import PayrollDetailsPage from "@/pages/payroll/PayrollDetailsPage"
import DeliveriesPage from "@/pages/deliveries/DeliveriesPage"
import CreateDeliveryPage from "@/pages/deliveries/CreateDeliveryPage"
import DeliveryDetailsPage from "@/pages/deliveries/DeliveryDetailsPage"
import DispatchPage from "@/pages/deliveries/DispatchPage"
import ReportPage from "@/pages/reports/ReportPage"
import ReportsPage from "@/pages/reports/ReportsPage"
import AdministrationPage from "@/pages/administration/AdministrationPage"
import UserEditorPage from "@/pages/administration/UserEditorPage"
import AuditLogPage from "@/pages/administration/AuditLogPage"
import LoginPage from "@/pages/auth/LoginPage"
import { roleCan, useSession } from "@/lib/session"
import { navItems } from "@/routes/navigation"

/** Production staff start at the board; others at the first section they can use. */
function HomeRedirect() {
  const role = useSession().data?.role
  const home = navItems.find((item) => roleCan(role, item.permission))
  return <Navigate to={role === "production" ? "/production" : (home?.path ?? "/orders")} replace />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AppLayout />}>
        <Route index element={<HomeRedirect />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/new" element={<CreateOrderPage />} />
        {/*
          Order creation follows the backend lifecycle: step 1 POSTs /orders, which
          creates a DRAFT and returns its orderId; dresses are then POSTed against
          that id. So steps 2 and 3 carry the orderId in the URL, which also means
          a refresh mid-flow keeps the draft instead of losing it.
        */}
        <Route path="orders/:orderId/dresses/new" element={<AddDressPage />} />
        <Route path="orders/:orderId/review" element={<ReviewOrderPage />} />
        <Route path="orders/:orderId" element={<OrderDetailsPage />} />
        <Route path="orders/:orderId/payment" element={<RecordPaymentPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="customers/:customerId" element={<CustomerProfilePage />} />
        <Route path="customers/new" element={<CustomerEditorPage />} />
        <Route path="customers/:customerId/edit" element={<CustomerEditorPage />} />
        <Route path="wearers" element={<WearersPage />} />
        <Route path="wearers/new" element={<WearerEditorPage />} />
        <Route path="wearers/:wearerId/edit" element={<WearerEditorPage />} />
        <Route path="wearers/:wearerId" element={<WearerProfilePage />} />
        <Route path="wearers/:wearerId/measurements/new" element={<NewMeasurementPage />} />
        <Route path="catalogue" element={<CataloguePage />} />
        <Route path="catalogue/collections/new" element={<CollectionEditorPage />} />
        <Route path="catalogue/collections/:collectionId/edit" element={<CollectionEditorPage />} />
        <Route path="catalogue/collections/:collectionId" element={<CollectionDetailsPage />} />
        <Route path="catalogue/articles/new" element={<ArticleEditorPage />} />
        {/* The API looks articles up by integer id; it has no lookup by SKU. */}
        <Route path="catalogue/articles/:articleId" element={<ArticleEditorPage />} />
        <Route path="size-charts" element={<SizeChartsPage />} />
        <Route path="size-charts/new" element={<NewChartPage />} />
        <Route path="size-charts/:chartId" element={<ChartEditorPage />} />
        <Route path="production" element={<ProductionPage />} />
        <Route path="production/dresses/:dressId/schedule" element={<ScheduleStagesPage />} />
        <Route path="production/dresses/:dressId" element={<DressWorkflowPage />} />
        {/*
          dressStageId = one stage of one dress (dress_production_stage), NOT the
          catalogue stageId (production_stage). The two are easy to confuse.
        */}
        <Route path="production/stages/:dressStageId" element={<StageDetailsPage />} />
        <Route path="production/stages/:dressStageId/assign" element={<AssignEmployeePage />} />
        <Route path="production/assignments/:assignmentId" element={<WorkSessionPage />} />
        <Route path="production/stages/:dressStageId/rework" element={<ReworkPage />} />
        <Route path="employees" element={<EmployeesPage />} />
        <Route path="employees/:employeeId" element={<EmployeeProfilePage />} />
        <Route path="employees/new" element={<EmployeeEditorPage />} />
        <Route path="employees/:employeeId/edit" element={<EmployeeEditorPage />} />
        <Route path="employees/:employeeId/compensation" element={<CompensationPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="attendance/record" element={<AttendanceEditorPage />} />
        <Route path="attendance/:attendanceId" element={<AttendanceEditorPage />} />
        <Route path="inventory" element={<InventoryPage />} />
        {/* materialId, not the material code: ids are what an endpoint will take. */}
        <Route path="inventory/materials/:materialId" element={<MaterialDetailsPage />} />
        <Route path="inventory/materials/new" element={<MaterialEditorPage />} />
        <Route path="inventory/materials/:materialId/edit" element={<MaterialEditorPage />} />
        <Route path="inventory/materials/:materialId/transaction" element={<StockTransactionPage />} />
        <Route path="inventory/suppliers" element={<SuppliersPage />} />
        <Route path="inventory/suppliers/new" element={<SupplierEditorPage />} />
        <Route path="inventory/suppliers/:supplierId" element={<SupplierEditorPage />} />
        <Route path="payroll" element={<PayrollPage />} />
        <Route path="payroll/generate" element={<GeneratePayrollPage />} />
        <Route path="payroll/:payrollId" element={<PayrollDetailsPage />} />
        <Route path="deliveries" element={<DeliveriesPage />} />
        <Route path="deliveries/new" element={<CreateDeliveryPage />} />
        <Route path="deliveries/:deliveryId" element={<DeliveryDetailsPage />} />
        <Route path="deliveries/:deliveryId/dispatch" element={<DispatchPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="reports/:report" element={<ReportPage />} />
        <Route path="administration" element={<AdministrationPage />} />
        <Route path="administration/users/new" element={<UserEditorPage />} />
        <Route path="administration/users/:userId" element={<UserEditorPage />} />
        <Route path="administration/audit-log" element={<AuditLogPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
