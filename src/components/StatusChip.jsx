import { Chip } from '@mui/material'

const COLORS

 = {
  ACTIVE: 'success',
  COMPLETED: 'success',
  RECEIVED: 'success',
  ACCEPTED: 'success',
  PENDING: 'warning',
  SENT: 'info',
  PARTIALLY_RECEIVED: 'info',
  REJECTED: 'error',
  CANCELLED: 'default',
  INACTIVE: 'default',
}

export default function StatusChip({ status }) {
  return (
    <Chip
      size="small"
      label={status.replace(/_/g, ' ')}
      color={COLORS[status.toUpperCase()] ?? 'default'}
    />
  )
}
