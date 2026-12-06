import { useMemo, useState } from 'react'
import {
  Alert,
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
  Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/AddRounded'
import DeleteIcon from '@mui/icons-material/DeleteRounded'
import SendIcon from '@mui/icons-material/SendRounded'
import PageHeader from '../../components/PageHeader'
import StatusChip from '../../components/StatusChip'
import ConfirmDialog from '../../components/ConfirmDialog'
import EmptyRow from '../../components/EmptyRow'
import { useToast } from '../../components/Toast'
import { useGetMedicinesQuery, useGetSuppliersQuery } from '../../services/api'
import {
  useAddPurchaseOrderItemMutation,
  useCancelPurchaseOrderMutation,
  useCreatePurchaseOrderMutation,
  useDeletePurchaseOrderItemMutation,
  useDeletePurchaseOrderMutation,
  useGetPurchaseOrderItemsQuery,
  useGetPurchaseOrdersQuery,
  useSendPurchaseOrderMutation,
} from '../../services/adminApi'

import { dateOnly, dateTime, errorMessage, money, nowLocalIso } from '../../utils/format'

const STATUSES = [
  'ALL',
  'PENDING',
  'SENT',
  'ACCEPTED',
  'REJECTED',
  'PARTIALLY_RECEIVED',
  'RECEIVED',
  'CANCELLED',
]

function orderNumber() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `PO-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `-${Math.floor(Math.random() * 9000 + 1000)}`
  )
}

export default function PurchaseOrdersPage() {
  const { notify } = useToast()
  const { data: orders = [], isLoading } = useGetPurchaseOrdersQuery()
  const { data: suppliers = [] } = useGetSuppliersQuery()
  const [createOrder, { isLoading: creating }] = useCreatePurchaseOrderMutation()

  const [statusFilter, setStatusFilter] = useState('ALL')
  const [newOpen, setNewOpen] = useState(false)
  const [supplierId, setSupplierId] = useState('')
  const [expectedDate, setExpectedDate] = useState('')
  const [selectedId, setSelectedId] = useState(null)

  const sorted = useMemo(
    () =>
      [...orders]
        .filter((o) => statusFilter === 'ALL' || o.status === statusFilter)
        .sort((a, b) => b.orderDate.localeCompare(a.orderDate)),
    [orders, statusFilter],
  )

  // Always read the freshest copy so the dialog updates after actions.
  const selected = orders.find((o) => o.purchaseOrderId === selectedId) ?? null

  const handleCreate = async () => {
    try {
      const created = await createOrder({
        supplierId,
        body: {
          orderNumber: orderNumber(),
          orderDate: nowLocalIso(),
          expectedDate: expectedDate || undefined,
          status: 'PENDING',
          totalAmount: 0,
        },
      }).unwrap()
      notify('Draft order created. Add the medicines you need.')
      setNewOpen(false)
      setSupplierId('')
      setExpectedDate('')
      setSelectedId(created.purchaseOrderId)
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  return (
    <>
      <PageHeader
        title="Purchase orders"
        subtitle="Order medicines from suppliers. They accept or reject online."
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setNewOpen(true)}>
            New order
          </Button>
        }
      />

      <TextField
        select
        size="small"
        label="Status"
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        sx={{ mb: 2, minWidth: 220 }}
      >
        {STATUSES.map((s) => (
          <MenuItem key={s} value={s}>
            {s === 'ALL' ? 'All orders' : s.replace(/_/g, ' ')}
          </MenuItem>
        ))}
      </TextField>

      <Paper sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Order</TableCell>
              <TableCell>Supplier</TableCell>
              <TableCell>Ordered</TableCell>
              <TableCell>Expected</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right" />
            </TableRow>
          </TableHead>
          <TableBody>
            {sorted.map((o) => (
              <TableRow key={o.purchaseOrderId} hover>
                <TableCell sx={{ fontWeight: 600 }}>{o.orderNumber}</TableCell>
                <TableCell>{o.supplier.supplierName}</TableCell>
                <TableCell>{dateOnly(o.orderDate)}</TableCell>
                <TableCell>{o.expectedDate ? dateOnly(o.expectedDate) : '-'}</TableCell>
                <TableCell align="right">{money(o.totalAmount)}</TableCell>
                <TableCell>
                  <StatusChip status={o.status} />
                </TableCell>
                <TableCell align="right">
                  <Button size="small" onClick={() => setSelectedId(o.purchaseOrderId)}>
                    Open
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && sorted.length === 0 && (
              <EmptyRow colSpan={7} text="No purchase orders found" />
            )}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={newOpen} onClose={() => setNewOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>New purchase order</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 2 }}>
          <TextField
            sx={{ mt: 1 }}
            select
            label="Supplier"
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            required
          >
            {suppliers.map((s) => (
              <MenuItem key={s.supplierId} value={s.supplierId}>
                {s.supplierName}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Expected delivery date (optional)"
            type="date"
            value={expectedDate}
            onChange={(e) => setExpectedDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setNewOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={!supplierId || creating} onClick={handleCreate}>
            Create draft
          </Button>
        </DialogActions>
      </Dialog>

      <OrderDialog order={selected} onClose={() => setSelectedId(null)} />
    </>
  )
}

function OrderDialog({
  order,
  onClose,
}

) {
  const { notify } = useToast()
  const { data: items = [] } = useGetPurchaseOrderItemsQuery(
    order?.purchaseOrderId ?? '',
    { skip: !order },
  )
  const { data: medicines = [] } = useGetMedicinesQuery()
  const [addItem, { isLoading: adding }] = useAddPurchaseOrderItemMutation()
  const [removeItem] = useDeletePurchaseOrderItemMutation()
  const [sendOrder, { isLoading: sending }] = useSendPurchaseOrderMutation()
  const [cancelOrder] = useCancelPurchaseOrderMutation()
  const [deleteOrder] = useDeletePurchaseOrderMutation()

  const [medicineId, setMedicineId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unitPrice, setUnitPrice] = useState('')
  const [confirm, setConfirm] = useState(null)

  const isDraft = order?.status === 'PENDING'
  const onOrder = new Set(items.map((i) => i.medicine.medicineId))

  const run = async (action, success) => {
    try {
      await action()
      notify(success)
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  const handleAdd = async () => {
    if (!order) return
    const q = Number(quantity)
    const price = Number(unitPrice)
    await run(async () => {
      await addItem({
        poId: order.purchaseOrderId,
        medicineId,
        body: { quantity: q, unitPrice: price, totalPrice: q * price },
      }).unwrap()
      setMedicineId('')
      setQuantity('')
      setUnitPrice('')
    }, 'Medicine added to the order')
  }

  return (
    <Dialog open={Boolean(order)} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        {order?.orderNumber}
        {order && <StatusChip status={order.status} />}
      </DialogTitle>
      <DialogContent>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          {order?.supplier.supplierName} - ordered {dateTime(order?.orderDate)}
          {order?.expectedDate && ` - expected ${dateOnly(order.expectedDate)}`}
        </Typography>

        {order?.status === 'REJECTED' && (
          <Alert severity="error" sx={{ mb: 2 }}>
            Rejected by the supplier{order.responseNote ? `: ${order.responseNote}` : ''}
          </Alert>
        )}
        {order?.status === 'ACCEPTED' && (
          <Alert severity="success" sx={{ mb: 2 }}>
            Accepted by the supplier. When the goods arrive, create a GRN and choose this order.
          </Alert>
        )}
        {order?.invoiceNumber && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Supplier invoice {order.invoiceNumber} - {money(order.invoiceAmount)} -{' '}
            {dateOnly(order.invoiceDate)}
          </Alert>
        )}

        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Medicine</TableCell>
              <TableCell align="right">Quantity</TableCell>
              <TableCell align="right">Unit price</TableCell>
              <TableCell align="right">Total</TableCell>
              {isDraft && <TableCell />}
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.orderItemId}>
                <TableCell>{item.medicine.medicineName}</TableCell>
                <TableCell align="right">{item.quantity}</TableCell>
                <TableCell align="right">{money(item.unitPrice)}</TableCell>
                <TableCell align="right">{money(item.totalPrice)}</TableCell>
                {isDraft && (
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={() =>
                        run(() => removeItem(item.orderItemId).unwrap(), 'Item removed')
                      }
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {items.length === 0 && <EmptyRow colSpan={isDraft ? 5 : 4} text="No medicines on this order yet" />}
          </TableBody>
        </Table>

        <Typography align="right" sx={{ fontWeight: 800, mt: 1.5 }}>
          Order total: {money(order?.totalAmount)}
        </Typography>

        {isDraft && (
          <Box sx={{ mt: 3 }}>
            <Typography sx={{ fontWeight: 700, mb: 1 }}>Add a medicine</Typography>
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr 1fr auto' }, alignItems: 'start' }}>
              <TextField
                select
                label="Medicine"
                value={medicineId}
                onChange={(e) => setMedicineId(e.target.value)}
              >
                {medicines
                  .filter((m) => !onOrder.has(m.medicineId))
                  .map((m) => (
                    <MenuItem key={m.medicineId} value={m.medicineId}>
                      {m.medicineName}
                    </MenuItem>
                  ))}
              </TextField>
              <TextField
                label="Quantity"
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
              <TextField
                label="Unit price"
                type="number"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
              />
              <Button
                variant="outlined"
                sx={{ height: 56 }}
                disabled={adding || !medicineId || Number(quantity) <= 0 || unitPrice === ''}
                onClick={handleAdd}
              >
                Add
              </Button>
            </Box>
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 2, flexWrap: 'wrap', gap: 1 }}>
        {order && (order.status === 'PENDING' || order.status === 'CANCELLED') && (
          <Button color="error" onClick={() => setConfirm('delete')}>
            Delete
          </Button>
        )}
        {order && (order.status === 'PENDING' || order.status === 'SENT') && (
          <Button color="warning" onClick={() => setConfirm('cancel')}>
            Cancel order
          </Button>
        )}
        <Box sx={{ flexGrow: 1 }} />
        <Button onClick={onClose}>Close</Button>
        {isDraft && (
          <Button
            variant="contained"
            startIcon={<SendIcon />}
            disabled={items.length === 0 || sending}
            onClick={() =>
              run(
                () => sendOrder(order.purchaseOrderId).unwrap(),
                'Order sent. The supplier has been notified.',
              )
            }
          >
            Send to supplier
          </Button>
        )}
      </DialogActions>

      <ConfirmDialog
        open={confirm === 'cancel'}
        title="Cancel this order?"
        message="The supplier is told the order was cancelled."
        confirmLabel="Cancel order"
        onConfirm={() =>
          run(() => cancelOrder(order.purchaseOrderId).unwrap(), 'Order cancelled')
        }
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete this order?"
        message="The order and its items are removed for good."
        confirmLabel="Delete"
        onConfirm={() =>
          run(async () => {
            await deleteOrder(order.purchaseOrderId).unwrap()
            onClose()
          }, 'Order deleted')
        }
        onClose={() => setConfirm(null)}
      />
    </Dialog>
  )
}
