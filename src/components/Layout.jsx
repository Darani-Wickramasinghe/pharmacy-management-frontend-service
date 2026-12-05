import { Fragment, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  AppBar,
  Avatar,
  Box,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import MenuIcon from '@mui/icons-material/MenuRounded'
import LogoutIcon from '@mui/icons-material/LogoutRounded'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { loggedOut } from '../features/auth/authSlice'
import { api } from '../services/api'
import { NAV_ITEMS, pageTitle } from '../utils/nav'
import BrandLogo from './BrandLogo'
import NotificationBell from './NotificationBell'

const DRAWER_WIDTH = 268

export default function Layout() {
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useAppDispatch()
  const { username, role } = useAppSelector((s) => s.auth)

  const items = NAV_ITEMS.filter((item) => role && item.roles.includes(role))
  const groups = [...new Set(items.map((item) => item.group))]

  const handleLogout = () => {
    dispatch(loggedOut())
    // Clears cached data so the next user never sees it.
    dispatch(api.util.resetApiState())
    navigate('/login', { replace: true })
  }

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ px: 2.5, py: 2.5 }}>
        <BrandLogo />
      </Box>

      <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 1.5 }}>
        {groups.map((group) => (
          <Fragment key={group}>
            <List
              dense
              subheader={
                <ListSubheader
                  disableSticky
                  sx={{
                    bgcolor: 'transparent',
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    lineHeight: '28px',
                    mt: 1,
                  }}
                >
                  {group}
                </ListSubheader>
              }
            >
              {items
                .filter((item) => item.group === group)
                .map((item) => (
                  <ListItemButton
                    key={item.path}
                    component={NavLink}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    sx={{
                      borderRadius: 2.5,
                      mb: 0.5,
                      py: 1,
                      color: 'text.secondary',
                      '& .MuiListItemIcon-root': { color: 'inherit', minWidth: 38 },
                      '&:hover': { bgcolor: 'primary.light' },
                      '&.active': {
                        bgcolor: 'primary.light',
                        color: 'primary.main',
                        '& .MuiListItemText-primary': { fontWeight: 700 },
                      },
                    }}
                  >
                    <ListItemIcon>{item.icon}</ListItemIcon>
                    <ListItemText primary={item.label} />
                  </ListItemButton>
                ))}
            </List>
          </Fragment>
        ))}
      </Box>

      <Box
        sx={{
          m: 1.5,
          p: 1.5,
          borderRadius: 3,
          bgcolor: '#f1f7fc',
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
        }}
      >
        <Avatar sx={{ bgcolor: 'primary.main', width: 38, height: 38, fontWeight: 700 }}>
          {(username ?? '?').charAt(0).toUpperCase()}
        </Avatar>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
            {username}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {role}
          </Typography>
        </Box>
        <Tooltip title="Sign out">
          <IconButton size="small" onClick={handleLogout}>
            <LogoutIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        elevation={0}
        className="no-print"
        sx={{
          zIndex: (t) => t.zIndex.drawer + 1,
          ml: { md: `${DRAWER_WIDTH}px` },
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          bgcolor: 'rgba(243,248,252,0.85)',
          backdropFilter: 'blur(10px)',
          color: 'text.primary',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Toolbar>
          {!isDesktop && (
            <IconButton edge="start" onClick={() => setMobileOpen(true)} sx={{ mr: 1 }}>
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            {pageTitle(location.pathname)}
          </Typography>
          <NotificationBell />
        </Toolbar>
      </AppBar>

      <Drawer
        variant={isDesktop ? 'permanent' : 'temporary'}
        open={isDesktop || mobileOpen}
        onClose={() => setMobileOpen(false)}
        className="no-print"
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            borderRight: '1px solid',
            borderColor: 'divider',
          },
        }}
      >
        {drawerContent}
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, md: 4 }, minWidth: 0 }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  )
}
