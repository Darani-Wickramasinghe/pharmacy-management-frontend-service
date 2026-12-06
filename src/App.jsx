import { Navigate, Route, Routes } from 'react-router-dom'
import { useAppSelector } from './app/hooks'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/auth/LoginPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'
import DashboardPage from './pages/DashboardPage'
import PosPage from './pages/pos/PosPage'
import SalesPage from './pages/pos/SalesPage'
import MedicinesPage from './pages/inventory/MedicinesPage'
import StockPage from './pages/inventory/StockPage'
import GrnPage from './pages/inventory/GrnPage'
import StockHistoryPage from './pages/inventory/StockHistoryPage'
import PurchaseOrdersPage from './pages/purchasing/PurchaseOrdersPage'
import SuppliersPage from './pages/purchasing/SuppliersPage'
import ReportsPage from './pages/reports/ReportsPage'
import UsersPage from './pages/admin/UsersPage'
import AuditLogPage from './pages/admin/AuditLogPage'
import NotificationsPage from './pages/common/NotificationsPage'
import SupplierOrdersPage from './pages/supplier/SupplierOrdersPage'
import { homeFor } from './utils/nav'

export default function App() {
  const role = useAppSelector((s) => s.auth.role)

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/notifications" element={<NotificationsPage />} />

          {/* Admin and pharmacist */}
          <Route element={<ProtectedRoute roles={['ADMIN', 'PHARMACIST']} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/medicines" element={<MedicinesPage />} />
            <Route path="/stock" element={<StockPage />} />
            <Route path="/grn" element={<GrnPage />} />
            <Route path="/stock-history" element={<StockHistoryPage />} />
            <Route path="/purchase-orders" element={<PurchaseOrdersPage />} />
            <Route path="/suppliers" element={<SuppliersPage />} />
          </Route>

          {/* Admin only */}
          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/audit" element={<AuditLogPage />} />
          </Route>

          {/* Only ADMIN and CASHIER can take payments */}
          <Route element={<ProtectedRoute roles={['CASHIER', 'ADMIN']} />}>
            <Route path="/pos" element={<PosPage />} />
          </Route>

          <Route
            element={
              <ProtectedRoute roles={['CASHIER', 'ADMIN', 'PHARMACIST']} />
            }
          >
            <Route path="/sales" element={<SalesPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={['SUPPLIER']} />}>
            <Route path="/supplier/orders" element={<SupplierOrdersPage />} />
          </Route>
        </Route>
      </Route>

      <Route
        path="*"
        element={<Navigate to={role ? homeFor(role) : '/login'} replace />}
      />
    </Routes>
  )
}
