import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Popover,
  Typography,
} from '@mui/material'
import NotificationsIcon from '@mui/icons-material/Notifications'
import {
  useGetUnreadCountQuery,
  useGetUnreadNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from '../services/api'
import { dateTime } from '../utils/format'

export default function NotificationBell() {
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState(null)

  // Checks for new notifications every 30 seconds.
  const { data: count } = useGetUnreadCountQuery(undefined, {
    pollingInterval: 30000,
  })
  const { data: unread = [] } = useGetUnreadNotificationsQuery(undefined, {
    skip: !anchor,
  })
  const [markRead] = useMarkNotificationReadMutation()
  const [markAll] = useMarkAllNotificationsReadMutation()

  return (
    <>
      <IconButton color="inherit" onClick={(e) => setAnchor(e.currentTarget)}>
        <Badge badgeContent={count?.count ?? 0} color="error" max={99}>
          <NotificationsIcon />
        </Badge>
      </IconButton>

      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={{ width: 360, maxWidth: '90vw' }}>
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between' }}>
            <Typography sx={{ fontWeight: 700 }}>Notifications</Typography>
            <Button size="small" onClick={() => markAll()}>
              Mark all read
            </Button>
          </Box>
          <Divider />
          <List dense sx={{ maxHeight: 360, overflow: 'auto' }}>
            {unread.length === 0 && (
              <Typography sx={{ p: 2 }} color="text.secondary">
                You are all caught up.
              </Typography>
            )}
            {unread.slice(0, 8).map((n) => (
              <ListItemButton
                key={n.notificationId}
                onClick={() => markRead(n.notificationId)}
              >
                <ListItemText
                  primary={n.title}
                  secondary={`${n.message} - ${dateTime(n.createdAt)}`}
                  slotProps={{ secondary: { sx: { whiteSpace: 'normal' } } }}
                />
              </ListItemButton>
            ))}
          </List>
          <Divider />
          <Box sx={{ p: 1, textAlign: 'center' }}>
            <Button
              size="small"
              onClick={() => {
                setAnchor(null)
                navigate('/notifications')
              }}
            >
              View all
            </Button>
          </Box>
        </Box>
      </Popover>
    </>
  )
}
