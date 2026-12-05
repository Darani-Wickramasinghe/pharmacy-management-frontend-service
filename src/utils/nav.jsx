import DashboardIcon from '@mui/icons-material/SpaceDashboardRounded'
import PointOfSaleIcon from '@mui/icons-material/PointOfSaleRounded'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLongRounded'
import MedicationIcon from '@mui/icons-material/MedicationRounded'
import InventoryIcon from '@mui/icons-material/Inventory2Rounded'
import LocalShippingIcon from '@mui/icons-material/LocalShippingRounded'
import HistoryIcon from '@mui/icons-material/HistoryRounded'
import ShoppingCartIcon from '@mui/icons-material/ShoppingCartRounded'
import StorefrontIcon from '@mui/icons-material/StorefrontRounded'
import BarChartIcon from '@mui/icons-material/BarChartRounded'
import GroupIcon from '@mui/icons-material/GroupRounded'
import FactCheckIcon from '@mui/icons-material/FactCheckRounded'
import NotificationsIcon from '@mui/icons-material/NotificationsRounded'
import AssignmentIcon from '@mui/icons-material/AssignmentRounded'

const STAFF = ['ADMIN', 'PHARMACIST']

export const NAV_ITEMS = [
  { group: 'Overview', label: 'Dashboard', path: '/dashboard', icon: <DashboardIcon />, roles: STAFF },

  { group: 'Sales', label: 'Point of Sale', path: '/pos', icon: <PointOfSaleIcon />, roles: ['CASHIER', 'ADMIN'] },
  { group: 'Sales', label: 'Sales', path: '/sales', icon: <ReceiptLongIcon />, roles: ['CASHIER', 'ADMIN', 'PHARMACIST'] },

  { group: 'Inventory', label: 'Medicines', path: '/medicines', icon: <MedicationIcon />, roles: STAFF },
  { group: 'Inventory', label: 'Stock & Batches', path: '/stock', icon: <InventoryIcon />, roles: STAFF },
  { group: 'Inventory', label: 'Goods Received', path: '/grn', icon: <LocalShippingIcon />, roles: STAFF },
  { group: 'Inventory', label: 'Stock History', path: '/stock-history', icon: <HistoryIcon />, roles: STAFF },

  { group: 'Purchasing', label: 'Purchase Orders', path: '/purchase-orders', icon: <ShoppingCartIcon />, roles: STAFF },
  { group: 'Purchasing', label: 'Suppliers', path: '/suppliers', icon: <StorefrontIcon />, roles: STAFF },

  { group: 'Administration', label: 'Reports', path: '/reports', icon: <BarChartIcon />, roles: ['ADMIN'] },
  { group: 'Administration', label: 'Users', path: '/users', icon: <GroupIcon />, roles: ['ADMIN'] },
  { group: 'Administration', label: 'Audit Log', path: '/audit', icon: <FactCheckIcon />, roles: ['ADMIN'] },

  { group: 'Orders', label: 'My Orders', path: '/supplier/orders', icon: <AssignmentIcon />, roles: ['SUPPLIER'] },

  { group: 'Account', label: 'Notifications', path: '/notifications', icon: <NotificationsIcon />, roles: ['ADMIN', 'PHARMACIST', 'CASHIER', 'SUPPLIER'] },
]

export function pageTitle(pathname) {
  const match = NAV_ITEMS.find((item) => pathname.startsWith(item.path))
  return match?.label ?? ''
}

export function homeFor(role) {
  switch (role) {
    case 'CASHIER':
      return '/pos'
    case 'SUPPLIER':
      return '/supplier/orders'
    default:
      return '/dashboard'
  }
}
