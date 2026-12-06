import { useState } from 'react'
import {
  Box,
  Button,
  Chip,
  FormControlLabel,
  IconButton,
  Pagination,
  Paper,
  Switch,
  Typography,
} from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'
import PageHeader from '../../components/PageHeader'
import {
  useDeleteNotificationMutation,
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from '../../services/api'
import { dateTime } from '../../utils/format'

const PAGE_SIZE = 10

const PRIORITY_COLOR = {
  HIGH: 'error',
  MEDIUM: 'warning',
}

export default function NotificationsPage() {
  const [page, setPage] = useState(0)
  const [unreadOnly, setUnreadOnly] = useState(false)

  const { data, isLoading } = useGetNotificationsQuery({
    page,
    size: PAGE_SIZE,
    unreadOnly,
  })
  const [markRead] = useMarkNotificationReadMutation()
  const [markAll] = useMarkAllNotificationsReadMutation()
  const [remove] = useDeleteNotificationMutation()

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="Low stock, expiry and purchase order alerts"
        action={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={unreadOnly}
                  onChange={(e) => {
                    setUnreadOnly(e.target.checked)
                    setPage(0)
                  }}
                />
              }
              label="Unread only"
            />
            <Button variant="outlined" onClick={() => markAll()}>
              Mark all read
            </Button>
          </Box>
        }
      />

      <Box sx={{ display: 'grid', gap: 1.5 }}>
        {data?.content.map((n) => (
          <Paper
            key={n.notificationId}
            sx={{
              p: 2,
              display: 'flex',
              gap: 2,
              alignItems: 'flex-start',
              borderLeft: 4,
              borderColor: n.isRead ? 'divider' : 'primary.main',
              opacity: n.isRead ? 0.75 : 1,
            }}
          >
            <Box sx={{ flexGrow: 1 }}>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography sx={{ fontWeight: n.isRead ? 500 : 800 }}>{n.title}</Typography>
                <Chip
                  size="small"
                  label={n.priority}
                  color={PRIORITY_COLOR[n.priority] ?? 'default'}
                />
                <Chip size="small" variant="outlined" label={n.notificationType.replace(/_/g, ' ')} />
              </Box>
              <Typography variant="body2">{n.message}</Typography>
              <Typography variant="caption" color="text.secondary">
                {dateTime(n.createdAt)}
              </Typography>
            </Box>
            {!n.isRead && (
              <Button size="small" onClick={() => markRead(n.notificationId)}>
                Mark read
              </Button>
            )}
            <IconButton size="small" onClick={() => remove(n.notificationId)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Paper>
        ))}

        {!isLoading && data?.content.length === 0 && (
          <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
            No notifications
          </Typography>
        )}
      </Box>

      {data && data.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Pagination
            count={data.totalPages}
            page={page + 1}
            onChange={(_e, value) => setPage(value - 1)}
          />
        </Box>
      )}
    </>
  )
}
