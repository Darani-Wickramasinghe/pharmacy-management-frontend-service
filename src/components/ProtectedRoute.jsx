import { Navigate, Outlet } from 'react-router-dom'
import { useAppSelector } from '../app/hooks'

import { homeFor } from '../utils/nav'

// Sends visitors who are not logged in to /login, and users without
// the right role back to their own home page.
export default function ProtectedRoute({ roles }) {
  const { token, role } = useAppSelector((s) => s.auth)

  if (!token || !role) return <Navigate to="/login" replace />

  if (roles && !roles.includes(role)) {
    return <Navigate to={homeFor(role)} replace />
  }

  return <Outlet />
}
