import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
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
import SaveIcon from '@mui/icons-material/SaveRounded'
import PageHeader from '../../components/PageHeader'
import StatusChip from '../../components/StatusChip'
import EmptyRow from '../../components/EmptyRow'
import { useToast } from '../../components/Toast'
import { useAppDispatch } from '../../app/hooks'
import {
  api,
  useCreateBatchMutation,
  useCreateGrnItemMutation,
  useCreateGrnMutation,
  useDeleteGrnItemMutation,
  useGetBatchesByMedicineQuery,
  useGetGrnItemsQuery,
  useGetGrnsQuery,
  useGetMedicinesQuery,
  useGetSuppliersQuery,
} from '../../services/api'
import {
  useGetPurchaseOrderItemsQuery,
  useGetPurchaseOrdersQuery,
} from '../../services/adminApi'

import { dateOnly, errorMessage, money, nowLocalIso, today } from '../../utils/format'

function newGrnNumber() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `GRN-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  )
}

export default function GrnPage() {
  const { notify } = useToast()
  const dispatch = useAppDispatch()

  const { data: grns = [], isLoading } = useGetGrnsQuery()
  const { data: suppliers = [] } = useGetSuppliersQuery()
  const { data: medicines = [] } = useGetMedicinesQuery()
  const { data: purchaseOrders = [] } = useGetPurchaseOrdersQuery()

  const [createGrn] = useCreateGrnMutation()
  const [createBatch] = useCreateBatchMutation()
  const [createGrnItem] = useCreateGrnItemMutation()

  // Header
  const [supplierId, setSupplierId] = useState('')
  const [purchaseOrderId, setPurchaseOrderId] = useState('')
  const [invoiceNo, setInvoiceNo] = useState('')

  // Line being typed
  const [medicineId, setMedicineId] = useState('')
  const [batchNumber, setBatchNumber] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [sellingPrice, setSellingPrice] = useState('')

  const [lines, setLines] = useState([])
  const [saving, setSaving] = useState(false)
  // Set when a GRN was created but some lines failed, so a retry
  // continues the same GRN instead of making a second one.
  const [partialGrnId, setPartialGrnId] = useState(null)
  const [viewing, setViewing] = useState(null)

  const receivableOrders = purchaseOrders.filter(
    (o) =>
      o.supplier.supplierId === supplierId &&
      (o.status === 'ACCEPTED' || o.status === 'PARTIALLY_RECEIVED'),
  )

  const { data: orderItems = [] } = useGetPurchaseOrderItemsQuery(purchaseOrderId, {
    skip: !purchaseOrderId,
  })
  const { data: medicineBatches = [] } = useGetBatchesByMedicineQuery(medicineId, {
    skip: !medicineId,
  })

  // Medicines offered: only those on the order when one is chosen.
  const medicineOptions = useMemo(() => {
    if (!purchaseOrderId) return medicines
    const ids = new Set(orderItems.map((i) => i.medicine.medicineId))
    return medicines.filter((m) => ids.has(m.medicineId))
  }, [medicines, purchaseOrderId, orderItems])

  const orderedQuantity = orderItems.find(
    (i) => i.medicine.medicineId === medicineId,
  )?.quantity

  // Fill prices from the newest batch of the medicine to save typing.
  useEffect(() => {
    if (medicineBatches.length === 0) return
    const latest = medicineBatches[medicineBatches.length - 1]
    setUnitCost((c) => (c === '' ? String(latest.purchasePrice) : c))
    setSellingPrice((p) => (p === '' ? String(latest.sellingPrice) : p))
  }, [medicineBatches])

  const total = lines.reduce((sum, l) => sum + l.quantity * l.unitCost, 0)
  const locked = Boolean(partialGrnId)

  const lineValid =
    medicineId !== '' &&
    batchNumber.trim() !== '' &&
    expiryDate > today() &&
    Number(quantity) > 0 &&
    unitCost !== '' &&
    sellingPrice !== ''

  const addLine = () => {
    const medicine = medicines.find((m) => m.medicineId === medicineId)
    if (!medicine) return

    setLines((current) => [
      ...current,
      {
        medicineId,
        medicineName: medicine.medicineName,
        batchNumber: batchNumber.trim(),
        expiryDate,
        quantity: Number(quantity),
        unitCost: Number(unitCost),
        sellingPrice: Number(sellingPrice),
      },
    ])
    setMedicineId('')
    setBatchNumber('')
    setExpiryDate('')
    setQuantity('')
    setUnitCost('')
    setSellingPrice('')
  }

  const resetAll = () => {
    setSupplierId('')
    setPurchaseOrderId('')
    setInvoiceNo('')
    setLines([])
    setPartialGrnId(null)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      let grnId = partialGrnId

      if (!grnId) {
        const grn = await createGrn({
          supplierId,
          purchaseOrderId: purchaseOrderId || undefined,
          body: {
            grnNumber: newGrnNumber(),
            supplierInvoiceNo: invoiceNo.trim() || undefined,
            receivedDate: nowLocalIso(),
            totalAmount: 0,
            status: 'RECEIVED',
          },
        }).unwrap()
        grnId = grn.grnId
        setPartialGrnId(grnId)
      }

      const remaining = [...lines]

      for (const line of lines) {
        // Reuse the batch when the number already exists for this
        // medicine, otherwise create it.
        const existing = await dispatch(
          api.endpoints.getBatchesByMedicine.initiate(line.medicineId, {
            forceRefetch: true,
            subscribe: false,
          }),
        ).unwrap()

        let batch = existing.find(
          (b) =>
            b.batchNumber.trim().toLowerCase() ===
            line.batchNumber.toLowerCase(),
        )

        if (!batch) {
          batch = await createBatch({
            medicineId: line.medicineId,
            body: {
              batchNumber: line.batchNumber,
              expiryDate: line.expiryDate,
              purchasePrice: line.unitCost,
              sellingPrice: line.sellingPrice,
              quantityReceived: 0,
              quantityAvailable: 0,
            },
          }).unwrap()
        }

        await createGrnItem({
          grnId,
          medicineId: line.medicineId,
          batchId: batch.batchId,
          body: {
            quantity: line.quantity,
            unitCost: line.unitCost,
            totalCost: line.quantity * line.unitCost,
          },
        }).unwrap()

        remaining.shift()
        setLines([...remaining])
      }

      notify('GRN saved and stock updated')
      resetAll()
    } catch (error) {
      notify(
        `${errorMessage(error)}. Lines that were saved are already in stock; fix the problem and press Save GRN again.`,
        'error',
      )
    } finally {
      setSaving(false)
    }
  }

  const sorted = [...grns].sort((a, b) => b.receivedDate.localeCompare(a.receivedDate))

  return (
    <>
      <PageHeader
        title="Goods received"
        subtitle="Record a delivery. New batches are created for you and stock is updated."
      />

      <Card sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          New GRN
        </Typography>

        {locked && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            This GRN was created but not every line was saved. Press Save GRN to
            continue with the lines that are left.
          </Alert>
        )}

        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, mb: 3 }}>
          <TextField
            select
            label="Supplier"
            value={supplierId}
            disabled={locked}
            onChange={(e) => {
              setSupplierId(e.target.value)
              setPurchaseOrderId('')
            }}
            required
          >
            {suppliers.map((s) => (
              <MenuItem key={s.supplierId} value={s.supplierId}>
                {s.supplierName}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Purchase order (optional)"
            value={purchaseOrderId}
            disabled={locked || !supplierId}
            onChange={(e) => {
              setPurchaseOrderId(e.target.value)
              setMedicineId('')
            }}
            helperText={
              supplierId && receivableOrders.length === 0
                ? 'No accepted orders for this supplier'
                : ' '
            }
          >
            <MenuItem value="">Not linked to an order</MenuItem>
            {receivableOrders.map((o) => (
              <MenuItem key={o.purchaseOrderId} value={o.purchaseOrderId}>
                {o.orderNumber}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Supplier invoice number (optional)"
            value={invoiceNo}
            disabled={locked}
            onChange={(e) => setInvoiceNo(e.target.value)}
          />
        </Box>

        <Typography sx={{ fontWeight: 700, mb: 1.5 }}>Add a received medicine</Typography>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' } }}>
          <TextField
            select
            label="Medicine"
            value={medicineId}
            onChange={(e) => {
              setMedicineId(e.target.value)
              setUnitCost('')
              setSellingPrice('')
            }}
            helperText={orderedQuantity ? `Ordered: ${orderedQuantity}` : ' '}
          >
            {medicineOptions.map((m) => (
              <MenuItem key={m.medicineId} value={m.medicineId}>
                {m.medicineName}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Batch number"
            value={batchNumber}
            onChange={(e) => setBatchNumber(e.target.value)}
            helperText="A new batch is created if this number is new"
          />
          <TextField
            label="Expiry date"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: today() } }}
            helperText=" "
          />
          <TextField
            label="Quantity"
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
          <TextField
            label="Unit cost (purchase price)"
            type="number"
            value={unitCost}
            onChange={(e) => setUnitCost(e.target.value)}
          />
          <TextField
            label="Selling price"
            type="number"
            value={sellingPrice}
            onChange={(e) => setSellingPrice(e.target.value)}
            helperText="Used only when the batch is new"
          />
        </Box>
        <Button
          sx={{ mt: 1 }}
          variant="outlined"
          startIcon={<AddIcon />}
          disabled={!lineValid || !supplierId}
          onClick={addLine}
        >
          Add to list
        </Button>

        <Paper variant="outlined" sx={{ mt: 3, overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Medicine</TableCell>
                <TableCell>Batch</TableCell>
                <TableCell>Expiry</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell align="right">Unit cost</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {lines.map((line, index) => (
                <TableRow key={`${line.medicineId}-${line.batchNumber}-${index}`}>
                  <TableCell>{line.medicineName}</TableCell>
                  <TableCell>{line.batchNumber}</TableCell>
                  <TableCell>{dateOnly(line.expiryDate)}</TableCell>
                  <TableCell align="right">{line.quantity}</TableCell>
                  <TableCell align="right">{money(line.unitCost)}</TableCell>
                  <TableCell align="right">{money(line.quantity * line.unitCost)}</TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={() => setLines((c) => c.filter((_l, i) => i !== index))}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {lines.length === 0 && <EmptyRow colSpan={7} text="No medicines added yet" />}
            </TableBody>
          </Table>
        </Paper>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2, flexWrap: 'wrap', gap: 2 }}>
          <Typography variant="h6">Total: {money(total)}</Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            {!locked && lines.length > 0 && (
              <Button onClick={resetAll} disabled={saving}>
                Clear
              </Button>
            )}
            <Button
              variant="contained"
              size="large"
              startIcon={<SaveIcon />}
              disabled={saving || lines.length === 0 || !supplierId}
              onClick={handleSave}
            >
              {saving ? 'Saving...' : 'Save GRN'}
            </Button>
          </Box>
        </Box>
      </Card>

      <Typography variant="h6" sx={{ mb: 1.5 }}>
        Received goods
      </Typography>
      <Paper sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>GRN</TableCell>
              <TableCell>Supplier</TableCell>
              <TableCell>Order</TableCell>
              <TableCell>Invoice</TableCell>
              <TableCell>Received</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell>Status</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {sorted.map((grn) => (
              <TableRow key={grn.grnId} hover>
                <TableCell sx={{ fontWeight: 600 }}>{grn.grnNumber}</TableCell>
                <TableCell>{grn.supplier.supplierName}</TableCell>
                <TableCell>{grn.purchaseOrder?.orderNumber ?? '-'}</TableCell>
                <TableCell>{grn.supplierInvoiceNo ?? '-'}</TableCell>
                <TableCell>{dateOnly(grn.receivedDate)}</TableCell>
                <TableCell align="right">{money(grn.totalAmount)}</TableCell>
                <TableCell>
                  <StatusChip status={grn.status} />
                </TableCell>
                <TableCell align="right">
                  <Button size="small" onClick={() => setViewing(grn)}>
                    Items
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && sorted.length === 0 && <EmptyRow colSpan={8} text="No GRNs yet" />}
          </TableBody>
        </Table>
      </Paper>

      <GrnItemsDialog grn={viewing} onClose={() => setViewing(null)} />
    </>
  )
}

function GrnItemsDialog({ grn, onClose }) {
  const { notify } = useToast()
  const { data: items = [] } = useGetGrnItemsQuery(grn?.grnId ?? '', { skip: !grn })
  const [removeItem] = useDeleteGrnItemMutation()

  return (
    <Dialog open={Boolean(grn)} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        {grn?.grnNumber} - {grn?.supplier.supplierName}
      </DialogTitle>
      <DialogContent>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Medicine</TableCell>
              <TableCell>Batch</TableCell>
              <TableCell>Expiry</TableCell>
              <TableCell align="right">Qty</TableCell>
              <TableCell align="right">Unit cost</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.grnItemId}>
                <TableCell>{item.medicine.medicineName}</TableCell>
                <TableCell>{item.batch.batchNumber}</TableCell>
                <TableCell>{dateOnly(item.batch.expiryDate)}</TableCell>
                <TableCell align="right">{item.quantity}</TableCell>
                <TableCell align="right">{money(item.unitCost)}</TableCell>
                <TableCell align="right">{money(item.totalCost)}</TableCell>
                <TableCell align="right">
                  <IconButton
                    size="small"
                    onClick={async () => {
                      try {
                        await removeItem(item.grnItemId).unwrap()
                        notify('Item removed and stock reversed', 'info')
                      } catch (error) {
                        notify(errorMessage(error), 'error')
                      }
                    }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && <EmptyRow colSpan={7} text="No items" />}
          </TableBody>
        </Table>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
          Removing an item takes its quantity back out of stock. It is refused if
          part of it was already sold.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  )
}
