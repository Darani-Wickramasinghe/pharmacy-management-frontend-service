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
import DeleteIcon from '@mui/icons-material/DeleteRounded'
import LinkIcon from '@mui/icons-material/LinkRounded'
import LinkOffIcon from '@mui/icons-material/LinkOffRounded'
import PageHeader from '../../components/PageHeader'
import StatusChip from '../../components/StatusChip'
import ConfirmDialog from '../../components/ConfirmDialog'
import EmptyRow from '../../components/EmptyRow'
import { useToast } from '../../components/Toast'
import { useAppSelector } from '../../app/hooks'
import { useGetSuppliersQuery } from '../../services/api'
import {
  useCreateSupplierMutation,
  useDeleteSupplierMutation,
  useGetUsersQuery,
  useLinkSupplierUserMutation,
  useUnlinkSupplierUserMutation,
  useUpdateSupplierMutation,

} from '../../services/adminApi'

import { errorMessage } from '../../utils/format'

const EMPTY = {
  supplierName: '',
  contactPerson: '',
  email: '',
  phone: '',
  address: '',
  status: 'ACTIVE',
}

export default function SuppliersPage() {
  const { notify } = useToast()
  const isAdmin = useAppSelector((s) => s.auth.role) === 'ADMIN'

  const { data: suppliers = [], isLoading } = useGetSuppliersQuery()
  // Only admins may list users and link logins.
  const { data: users = [] } = useGetUsersQuery(undefined, { skip: !isAdmin })

  const [createSupplier, { isLoading: creating }] = useCreateSupplierMutation()
  const [updateSupplier, { isLoading: updating }] = useUpdateSupplierMutation()
  const [deleteSupplier] = useDeleteSupplierMutation()
  const [linkUser] = useLinkSupplierUserMutation()
  const [unlinkUser] = useUnlinkSupplierUserMutation()

  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [deleting, setDeleting] = useState(null)
  const [linking, setLinking] = useState(null)
  const [linkUserId, setLinkUserId] = useState('')

  const supplierUsers = users.filter(
    (u) => u.role?.roleName?.toUpperCase() === 'SUPPLIER',
  )

  const set = (key, value) =>
    setForm((f) => ({ ...f, [key]: value }))

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY)
    setOpen(true)
  }

  const openEdit = (s) => {
    setEditingId(s.supplierId)
    setForm({
      supplierName: s.supplierName,
      contactPerson: s.contactPerson ?? '',
      email: s.email ?? '',
      phone: s.phone ?? '',
      address: s.address ?? '',
      status: s.status,
    })
    setOpen(true)
  }

  const handleSave = async () => {
    try {
      if (editingId) {
        await updateSupplier({ id: editingId, body: form }).unwrap()
        notify('Supplier updated')
      } else {
        await createSupplier(form).unwrap()
        notify('Supplier added')
      }
      setOpen(false)
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  const handleLink = async () => {
    if (!linking) return
    try {
      await linkUser({ supplierId: linking.supplierId, userId: linkUserId }).unwrap()
      notify('Login account linked')
      setLinking(null)
      setLinkUserId('')
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  return (
    <>
      <PageHeader
        title="Suppliers"
        subtitle="Companies you buy medicines from. Link a login so they can answer orders online."
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Add supplier
          </Button>
        }
      />

      <Paper sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Supplier</TableCell>
              <TableCell>Contact</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Portal login</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {suppliers.map((s) => (
              <TableRow key={s.supplierId} hover>
                <TableCell>
                  <Typography sx={{ fontWeight: 600 }}>{s.supplierName}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {s.contactPerson}
                  </Typography>
                </TableCell>
                <TableCell>{s.phone ?? '-'}</TableCell>
                <TableCell>{s.email ?? '-'}</TableCell>
                <TableCell>
                  {s.user ? (
                    <Chip size="small" color="primary" variant="outlined" label={s.user.username} />
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      Not linked
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <StatusChip status={s.status} />
                </TableCell>
                <TableCell align="right">
                  {isAdmin &&
                    (s.user ? (
                      <Tooltip title="Unlink login">
                        <IconButton
                          size="small"
                          onClick={async () => {
                            try {
                              await unlinkUser(s.supplierId).unwrap()
                              notify('Login unlinked', 'info')
                            } catch (error) {
                              notify(errorMessage(error), 'error')
                            }
                          }}
                        >
                          <LinkOffIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    ) : (
                      <Tooltip title="Link a login account">
                        <IconButton size="small" onClick={() => setLinking(s)}>
                          <LinkIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    ))}
                  <IconButton size="small" onClick={() => openEdit(s)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={() => setDeleting(s)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && suppliers.length === 0 && (
              <EmptyRow colSpan={6} text="No suppliers yet" />
            )}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editingId ? 'Edit supplier' : 'Add supplier'}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 2 }}>
          <TextField
            sx={{ mt: 1 }}
            label="Supplier name"
            value={form.supplierName}
            onChange={(e) => set('supplierName', e.target.value)}
            required
          />
          <TextField
            label="Contact person"
            value={form.contactPerson}
            onChange={(e) => set('contactPerson', e.target.value)}
          />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField
              label="Phone"
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
            />
            <TextField
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
            />
          </Box>
          <TextField
            label="Address"
            value={form.address}
            onChange={(e) => set('address', e.target.value)}
          />
          <TextField
            select
            label="Status"
            value={form.status}
            onChange={(e) => set('status', e.target.value)}
          >
            <MenuItem value="ACTIVE">Active</MenuItem>
            <MenuItem value="INACTIVE">Inactive</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!form.supplierName.trim() || creating || updating}
            onClick={handleSave}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(linking)} onClose={() => setLinking(null)} fullWidth maxWidth="xs">
        <DialogTitle>Link a login to {linking?.supplierName}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Create a user with the SUPPLIER role first (Users page), then pick it here.
          </Typography>
          <TextField
            select
            fullWidth
            label="Supplier user"
            value={linkUserId}
            onChange={(e) => setLinkUserId(e.target.value)}
            helperText={supplierUsers.length === 0 ? 'No users with the SUPPLIER role yet' : ' '}
          >
            {supplierUsers.map((u) => (
              <MenuItem key={u.userId} value={u.userId}>
                {u.username} ({u.firstName} {u.lastName})
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setLinking(null)}>Cancel</Button>
          <Button variant="contained" disabled={!linkUserId} onClick={handleLink}>
            Link login
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete supplier?"
        message={`Delete ${deleting?.supplierName}? A supplier that already has GRNs or orders cannot be deleted. Set it to Inactive instead.`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting) return
          try {
            await deleteSupplier(deleting.supplierId).unwrap()
            notify('Supplier deleted')
          } catch (error) {
            notify(errorMessage(error), 'error')
          }
        }}
        onClose={() => setDeleting(null)}
      />
    </>
  )
}
