import { useState } from 'react'
import {
  Box,
  Button,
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
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import PageHeader from '../../components/PageHeader'
import StatusChip from '../../components/StatusChip'
import ConfirmDialog from '../../components/ConfirmDialog'
import { useToast } from '../../components/Toast'
import {
  useCreateCategoryMutation,
  useCreateMedicineMutation,
  useDeleteMedicineMutation,
  useGetCategoriesQuery,
  useGetMedicinesQuery,
  useUpdateMedicineMutation,
} from '../../services/api'

import { errorMessage } from '../../utils/format'

const EMPTY = {
  category: null,
  medicineName: '',
  genericName: '',
  unit: 'TABLET',
  reorderLevel: 10,
  status: 'ACTIVE',
}

export default function MedicinesPage() {
  const { notify } = useToast()
  const { data: medicines = [], isLoading } = useGetMedicinesQuery()
  const { data: categories = [] } = useGetCategoriesQuery()
  const [createMedicine, { isLoading: creating }] = useCreateMedicineMutation()
  const [updateMedicine, { isLoading: updating }] = useUpdateMedicineMutation()
  const [deleteMedicine] = useDeleteMedicineMutation()
  const [createCategory] = useCreateCategoryMutation()

  const [filter, setFilter] = useState('')
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [newCategory, setNewCategory] = useState('')
  const [deleting, setDeleting] = useState(null)

  const visible = medicines.filter(
      (m) =>
          m.medicineName.toLowerCase().includes(filter.toLowerCase()) ||
          m.genericName?.toLowerCase().includes(filter.toLowerCase()),
  )

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY)
    setOpen(true)
  }

  const openEdit = (m) => {
    setEditingId(m.medicineId)
    setForm({
      category: m.category ? { categoryId: m.category.categoryId } : null,
      medicineName: m.medicineName,
      genericName: m.genericName,
      unit: m.unit,
      reorderLevel: m.reorderLevel,
      status: m.status,
    })
    setOpen(true)
  }

  const handleAddCategory = async () => {
    if (!newCategory.trim()) return
    try {
      const created = await createCategory({
        categoryName: newCategory.trim(),
      }).unwrap()
      setForm((f) => ({ ...f, category: { categoryId: created.categoryId } }))
      setNewCategory('')
      notify('Category added')
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  const handleSave = async () => {
    try {
      if (editingId) {
        await updateMedicine({ id: editingId, body: form }).unwrap()
        notify('Medicine updated')
      } else {
        await createMedicine(form).unwrap()
        notify('Medicine added')
      }
      setOpen(false)
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  const set = (key, value) =>
      setForm((f) => ({ ...f, [key]: value }))

  const valid =
      form.medicineName.trim() !== '' &&
      form.genericName.trim() !== '' &&
      form.unit.trim() !== '' &&
      form.reorderLevel >= 0

  return (
      <>
        <PageHeader
            title="Medicines"
            subtitle="The medicine catalogue. Stock is added through a GRN."
            action={
              <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
                Add medicine
              </Button>
            }
        />

        <TextField
            size="small"
            label="Search by name or generic name"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            sx={{ mb: 2, width: { xs: '100%', sm: 380 } }}
        />

        <Paper sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Generic name</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Unit</TableCell>
                <TableCell align="right">Reorder level</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((m) => (
                  <TableRow key={m.medicineId} hover>
                    <TableCell>{m.medicineName}</TableCell>
                    <TableCell>{m.genericName}</TableCell>
                    <TableCell>{m.category?.categoryName ?? '-'}</TableCell>
                    <TableCell>{m.unit}</TableCell>
                    <TableCell align="right">{m.reorderLevel}</TableCell>
                    <TableCell>
                      <StatusChip status={m.status} />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton size="small" onClick={() => openEdit(m)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" onClick={() => setDeleting(m)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
              ))}
              {!isLoading && visible.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      No medicines found
                    </TableCell>
                  </TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>

        <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
          <DialogTitle>{editingId ? 'Edit medicine' : 'Add medicine'}</DialogTitle>
          <DialogContent sx={{ display: 'grid', gap: 2, pt: 2 }}>
            <TextField
                sx={{ mt: 1 }}
                label="Medicine name"
                value={form.medicineName}
                onChange={(e) => set('medicineName', e.target.value)}
                required
            />
            <TextField
                label="Generic name"
                value={form.genericName}
                onChange={(e) => set('genericName', e.target.value)}
                required
            />
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: '1fr 1fr' }}>
              <TextField
                  label="Unit"
                  value={form.unit}
                  onChange={(e) => set('unit', e.target.value)}
                  required
              />
              <TextField
                  label="Reorder level"
                  type="number"
                  value={form.reorderLevel}
                  onChange={(e) => set('reorderLevel', Number(e.target.value))}
                  required
              />
            </Box>
            <TextField
                select
                label="Status"
                value={form.status}
                onChange={(e) => set('status', e.target.value)}
            >
              <MenuItem value="ACTIVE">Active</MenuItem>
              <MenuItem value="INACTIVE">Inactive</MenuItem>
            </TextField>
            <TextField
                select
                label="Category"
                value={form.category?.categoryId ?? ''}
                onChange={(e) =>
                    set('category', e.target.value ? { categoryId: e.target.value } : null)
                }
            >
              <MenuItem value="">None</MenuItem>
              {categories.map((c) => (
                  <MenuItem key={c.categoryId} value={c.categoryId}>
                    {c.categoryName}
                  </MenuItem>
              ))}
            </TextField>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField
                  size="small"
                  fullWidth
                  label="New category name"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
              />
              <Button onClick={handleAddCategory} disabled={!newCategory.trim()}>
                Add
              </Button>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button
                variant="contained"
                disabled={!valid || creating || updating}
                onClick={handleSave}
            >
              Save
            </Button>
          </DialogActions>
        </Dialog>

        <ConfirmDialog
            open={Boolean(deleting)}
            title="Delete medicine?"
            message={`Delete ${deleting?.medicineName}? A medicine that already has batches or sales cannot be deleted. Set it to Inactive instead.`}
            confirmLabel="Delete"
            onConfirm={async () => {
              if (!deleting) return
              try {
                await deleteMedicine(deleting.medicineId).unwrap()
                notify('Medicine deleted')
              } catch (error) {
                notify(errorMessage(error), 'error')
              }
            }}
            onClose={() => setDeleting(null)}
        />
      </>
  )
}
