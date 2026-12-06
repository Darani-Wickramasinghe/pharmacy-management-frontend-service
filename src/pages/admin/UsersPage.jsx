import { useState } from 'react'
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/AddRounded'
import EditIcon from '@mui/icons-material/EditRounded'
import BlockIcon from '@mui/icons-material/BlockRounded'
import PageHeader from '../../components/PageHeader'
import StatusChip from '../../components/StatusChip'
import ConfirmDialog from '../../components/ConfirmDialog'
import EmptyRow from '../../components/EmptyRow'
import { useToast } from '../../components/Toast'
import {
  useCreateUserMutation,
  useDeactivateUserMutation,
  useGetRolesQuery,
  useGetUsersQuery,
  useUpdateUserMutation,
} from '../../services/adminApi'

import { errorMessage } from '../../utils/format'

const MIN_PASSWORD = 8

const EMPTY = {
  username: '',
  password: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  status: 'ACTIVE',
  roleId: '',
}

export default function UsersPage() {
  const { notify } = useToast()
  const { data: users = [], isLoading } = useGetUsersQuery()
  const { data: roles = [] } = useGetRolesQuery()
  const [createUser, { isLoading: creating }] = useCreateUserMutation()
  const [updateUser, { isLoading: updating }] = useUpdateUserMutation()
  const [deactivate] = useDeactivateUserMutation()

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [deactivating, setDeactivating] = useState(null)

  const set = (key, value) =>
    setForm((f) => ({ ...f, [key]: value }))

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setOpen(true)
  }

  const openEdit = (u) => {
    setEditing(u)
    setForm({
      username: u.username,
      password: '',
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email ?? '',
      phone: u.phone ?? '',
      status: u.status,
      roleId: u.role?.roleId ?? '',
    })
    setOpen(true)
  }

  const handleSave = async () => {
    try {
      if (editing) {
        await updateUser({
          id: editing.userId,
          body: {
            firstName: form.firstName.trim(),
            lastName: form.lastName.trim(),
            email: form.email.trim() || undefined,
            phone: form.phone.trim() || undefined,
            status: form.status,
            roleId: form.roleId,
          },
        }).unwrap()
        notify('User updated')
      } else {
        await createUser({
          username: form.username.trim(),
          passwordHash: form.password,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim() || undefined,
          phone: form.phone.trim() || undefined,
          status: form.status,
          role: { roleId: form.roleId },
        }).unwrap()
        notify('User created')
      }
      setOpen(false)
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  const valid =
    form.firstName.trim() !== '' &&
    form.lastName.trim() !== '' &&
    form.roleId !== '' &&
    (editing
      ? true
      : form.username.trim() !== '' && form.password.length >= MIN_PASSWORD)

  return (
    <>
      <PageHeader
        title="Users"
        subtitle="Staff and supplier logins. Passwords are never shown."
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Add user
          </Button>
        }
      />

      <Paper sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>User</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Contact</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.userId} hover>
                <TableCell>
                  <Typography sx={{ fontWeight: 600 }}>{u.username}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {u.firstName} {u.lastName}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip size="small" variant="outlined" color="primary" label={u.role?.roleName} />
                </TableCell>
                <TableCell>{u.phone ?? '-'}</TableCell>
                <TableCell>{u.email ?? '-'}</TableCell>
                <TableCell>
                  <StatusChip status={u.status} />
                </TableCell>
                <TableCell align="right">
                  <IconButton size="small" onClick={() => openEdit(u)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                  {u.status.toUpperCase() === 'ACTIVE' && (
                    <Tooltip title="Deactivate">
                      <IconButton size="small" onClick={() => setDeactivating(u)}>
                        <BlockIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && users.length === 0 && <EmptyRow colSpan={6} text="No users" />}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editing ? `Edit ${editing.username}` : 'Add user'}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 2 }}>
          {!editing && (
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, mt: 1 }}>
              <TextField
                label="Username"
                value={form.username}
                onChange={(e) => set('username', e.target.value)}
                required
              />
              <TextField
                label="Password"
                type="password"
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
                helperText={`At least ${MIN_PASSWORD} characters`}
                error={form.password !== '' && form.password.length < MIN_PASSWORD}
                required
              />
            </Box>
          )}
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, mt: editing ? 1 : 0 }}>
            <TextField
              label="First name"
              value={form.firstName}
              onChange={(e) => set('firstName', e.target.value)}
              required
            />
            <TextField
              label="Last name"
              value={form.lastName}
              onChange={(e) => set('lastName', e.target.value)}
              required
            />
          </Box>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
            />
            <TextField
              label="Phone"
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
            />
          </Box>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField
              select
              label="Role"
              value={form.roleId}
              onChange={(e) => set('roleId', e.target.value)}
              required
            >
              {roles.map((r) => (
                <MenuItem key={r.roleId} value={r.roleId}>
                  {r.roleName}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Status"
              value={form.status}
              onChange={(e) => set('status', e.target.value)}
            >
              <MenuItem value="ACTIVE">Active</MenuItem>
              <MenuItem value="INACTIVE">Inactive</MenuItem>
            </TextField>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={!valid || creating || updating} onClick={handleSave}>
            Save user
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deactivating)}
        title="Deactivate user?"
        message={`${deactivating?.username} will no longer be able to sign in. Their sales and orders are kept.`}
        confirmLabel="Deactivate"
        onConfirm={async () => {
          if (!deactivating) return
          try {
            await deactivate(deactivating.userId).unwrap()
            notify('User deactivated', 'info')
          } catch (error) {
            notify(errorMessage(error), 'error')
          }
        }}
        onClose={() => setDeactivating(null)}
      />
    </>
  )
}
