import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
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
import DeleteIcon from '@mui/icons-material/Delete'
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart'
import PageHeader from '../../components/PageHeader'
import ReceiptDialog from '../../components/ReceiptDialog'
import ConfirmDialog from '../../components/ConfirmDialog'
import { useToast } from '../../components/Toast'
import {
  useAddSaleItemMutation,
  useCreateSaleMutation,
  useDeleteSaleMutation,
  useGetSaleItemsQuery,
  useGetMyDailyIncomeQuery,
  useGetSaleQuery,
  usePayMutation,
  usePosSearchQuery,
  useRemoveSaleItemMutation,
} from '../../services/api'

import { saveReceiptExtra } from '../../utils/receiptExtra'
import {
  dateOnly,
  errorMessage,
  invoiceNumber,
  money,
} from '../../utils/format'

const SALE_KEY = 'pos-sale-id'

function groupLines(items) {
  const lines = new Map()
  items.forEach((item) => {
    const key = item.lineGroupId ?? item.saleItemId
    const existing = lines.get(key)
    if (existing) {
      existing.quantity += item.quantity
      existing.total += item.totalPrice
    } else {
      lines.set(key, {
        key,
        firstItemId: item.saleItemId,
        name: item.medicine.medicineName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total: item.totalPrice,
      })
    }
  })
  return [...lines.values()]
}

export default function PosPage() {
  const { notify } = useToast()

  const [saleId, setSaleId] = useState(() =>
      sessionStorage.getItem(SALE_KEY),
  )
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [quantities, setQuantities] = useState({})
  const [discounts, setDiscounts] = useState({})
  const [method, setMethod] = useState('CASH')
  const [received, setReceived] = useState('')
  const [receiptSaleId, setReceiptSaleId] = useState(null)
  const [confirmCancel, setConfirmCancel] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  const { data: results = [], isFetching } = usePosSearchQuery(debounced, {
    skip: debounced.length < 2,
  })
  const { data: sale, error: saleError } = useGetSaleQuery(saleId ?? '', {
    skip: !saleId,
  })
  const { data: items = [] } = useGetSaleItemsQuery(saleId ?? '', {
    skip: !saleId,
  })

  const { data: income } = useGetMyDailyIncomeQuery()

  const [createSale] = useCreateSaleMutation()
  const [addItem, { isLoading: adding }] = useAddSaleItemMutation()
  const [removeItem] = useRemoveSaleItemMutation()
  const [pay, { isLoading: paying }] = usePayMutation()
  const [deleteSale] = useDeleteSaleMutation()

  const lines = useMemo(() => groupLines(items), [items])

  const saveSaleId = (id) => {
    setSaleId(id)
    if (id) sessionStorage.setItem(SALE_KEY, id)
    else sessionStorage.removeItem(SALE_KEY)
  }

  // A saved sale that no longer exists, or is already paid, is dropped.
  useEffect(() => {
    if (saleId && (saleError || sale?.status === 'COMPLETED')) {
      saveSaleId(null)
    }
  }, [saleId, saleError, sale?.status])

  const total = sale?.totalAmount ?? 0
  const receivedNumber = Number(received)
  const change = receivedNumber - total
  const canPay =
      Boolean(saleId) &&
      lines.length > 0 &&
      (method !== 'CASH' || (received !== '' && change >= 0))

  const handleAdd = async (medicine) => {
    if (!medicine.nextBatchId || medicine.sellingPrice == null) return

    const quantity = quantities[medicine.medicineId] ?? 1

    if (quantity < 1 || quantity > medicine.availableQuantity) {
      notify(`Quantity must be between 1 and ${medicine.availableQuantity}`, 'warning')
      return
    }

    const lineDiscount = discounts[medicine.medicineId] ?? 0
    if (lineDiscount < 0 || lineDiscount > quantity * medicine.sellingPrice) {
      notify('Discount cannot be negative or more than the line price', 'warning')
      return
    }

    try {
      let currentSaleId = saleId

      if (!currentSaleId) {
        const created = await createSale({
          invoiceNumber: invoiceNumber(),
          subtotal: 0,
          discount: 0,
          tax: 0,
          status: 'PENDING',
        }).unwrap()
        currentSaleId = created.saleId
        saveSaleId(currentSaleId)
      }

      await addItem({
        saleId: currentSaleId,
        medicineId: medicine.medicineId,
        batchId: medicine.nextBatchId,
        quantity,
        unitPrice: medicine.sellingPrice,
        discount: discounts[medicine.medicineId] ?? 0,
      }).unwrap()

      setQuantities((q) => ({ ...q, [medicine.medicineId]: 1 }))
      setDiscounts((d) => ({ ...d, [medicine.medicineId]: 0 }))
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  const handleRemove = async (line) => {
    if (!saleId) return
    try {
      await removeItem({ saleItemId: line.firstItemId, saleId }).unwrap()
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  const handlePay = async () => {
    if (!saleId) return
    try {
      await pay({ saleId, paymentMethod: method, amount: total }).unwrap()
      if (method === 'CASH' && received !== '') {
        saveReceiptExtra(saleId, { tendered: receivedNumber, change })
      }
      setReceiptSaleId(saleId)
      saveSaleId(null)
      setReceived('')
      notify('Payment completed')
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  const handleCancel = async () => {
    if (!saleId) return
    try {
      await deleteSale(saleId).unwrap()
      saveSaleId(null)
      notify('Sale cancelled and stock restored', 'info')
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  return (
      <>
        <PageHeader
            title="Point of Sale"
            subtitle="Search a medicine, add it to the bill and take payment"
        />

        {income && (
            <Paper
                sx={{
                  p: 2,
                  mb: 3,
                  display: 'flex',
                  gap: 4,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
            >
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Your sales today
                </Typography>
                <Typography variant="h6">{money(income.totalIncome)}</Typography>
              </Box>
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Bills completed
                </Typography>
                <Typography variant="h6">{income.salesCount}</Typography>
              </Box>
            </Paper>
        )}

        <Box
            sx={{
              display: 'grid',
              gap: 3,
              gridTemplateColumns: { xs: '1fr', lg: '1.2fr 1fr' },
              alignItems: 'start',
            }}
        >
          {/* ---------- Search ---------- */}
          <Paper sx={{ p: 2 }}>
            <TextField
                fullWidth
                label="Search medicine by name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
                helperText={
                  debounced.length > 0 && debounced.length < 2
                      ? 'Type at least 2 letters'
                      : isFetching
                          ? 'Searching...'
                          : ' '
                }
            />
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Medicine</TableCell>
                  <TableCell align="right">Price</TableCell>
                  <TableCell align="right">In stock</TableCell>
                  <TableCell width={260} align="right">
                    Qty / Discount
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {results.map((m) => {
                  const unavailable =
                      m.availableQuantity <= 0 ||
                      !m.nextBatchId ||
                      m.sellingPrice == null
                  return (
                      <TableRow key={m.medicineId} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {m.medicineName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {m.genericName}
                            {m.nextBatchExpiryDate &&
                                ` - expires ${dateOnly(m.nextBatchExpiryDate)}`}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">{money(m.sellingPrice)}</TableCell>
                        <TableCell align="right">
                          <Chip
                              size="small"
                              label={m.availableQuantity}
                              color={m.availableQuantity > 0 ? 'success' : 'error'}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                            <TextField
                                size="small"
                                type="number"
                                value={quantities[m.medicineId] ?? 1}
                                onChange={(e) =>
                                    setQuantities((q) => ({
                                      ...q,
                                      [m.medicineId]: Number(e.target.value),
                                    }))
                                }
                                slotProps={{
                                  htmlInput: { min: 1, max: m.availableQuantity },
                                }}
                                sx={{ width: 80 }}
                                disabled={unavailable}
                            />
                            <TextField
                                size="small"
                                type="number"
                                placeholder="Dis"
                                value={discounts[m.medicineId] ?? ''}
                                onChange={(e) =>
                                    setDiscounts((d) => ({
                                      ...d,
                                      [m.medicineId]: Number(e.target.value),
                                    }))
                                }
                                slotProps={{ htmlInput: { min: 0 } }}
                                sx={{ width: 90 }}
                                disabled={unavailable}
                            />
                            <IconButton
                                color="primary"
                                disabled={unavailable || adding}
                                onClick={() => handleAdd(m)}
                            >
                              <AddShoppingCartIcon />
                            </IconButton>
                          </Box>
                        </TableCell>
                      </TableRow>
                  )
                })}
                {debounced.length >= 2 && !isFetching && results.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} align="center">
                        No matching medicine found
                      </TableCell>
                    </TableRow>
                )}
              </TableBody>
            </Table>
          </Paper>

          {/* ---------- Bill ---------- */}
          <Paper sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Current bill
              </Typography>
              {sale && <Chip size="small" label={sale.invoiceNumber} />}
            </Box>

            {lines.length === 0 ? (
                <Alert severity="info">No items yet. Add a medicine from the search.</Alert>
            ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Item</TableCell>
                      <TableCell align="right">Qty</TableCell>
                      <TableCell align="right">Total</TableCell>
                      <TableCell />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {lines.map((line) => (
                        <TableRow key={line.key}>
                          <TableCell>
                            {line.name}
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                              {money(line.unitPrice)} each
                            </Typography>
                          </TableCell>
                          <TableCell align="right">{line.quantity}</TableCell>
                          <TableCell align="right">{money(line.total)}</TableCell>
                          <TableCell align="right">
                            <IconButton size="small" onClick={() => handleRemove(line)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                    ))}
                  </TableBody>
                </Table>
            )}

            <Box sx={{ mt: 2, display: 'grid', gap: 0.5 }}>
              <Total label="Subtotal" value={money(sale?.subtotal)} />
              <Total label="Discount" value={`- ${money(sale?.discount)}`} />
              <Total label="Tax" value={money(sale?.tax)} />
              <Total label="Total" value={money(total)} bold />
            </Box>

            <Box sx={{ mt: 2, display: 'grid', gap: 2 }}>
              <TextField
                  select
                  label="Payment method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
              >
                <MenuItem value="CASH">Cash</MenuItem>
                <MenuItem value="CARD">Card</MenuItem>
              </TextField>

              {method === 'CASH' && (
                  <TextField
                      label="Amount received"
                      type="number"
                      value={received}
                      onChange={(e) => setReceived(e.target.value)}
                      helperText={
                        received === ''
                            ? ' '
                            : change >= 0
                                ? `Change to give: ${money(change)}`
                                : `Short by ${money(-change)}`
                      }
                      error={received !== '' && change < 0}
                  />
              )}

              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={!canPay || paying}
                    onClick={handlePay}
                >
                  {paying ? 'Processing...' : `Pay ${money(total)}`}
                </Button>
                <Button
                    color="error"
                    variant="outlined"
                    disabled={!saleId}
                    onClick={() => setConfirmCancel(true)}
                >
                  Cancel
                </Button>
              </Box>
            </Box>
          </Paper>
        </Box>

        <ConfirmDialog
            open={confirmCancel}
            title="Cancel this sale?"
            message="All items are removed from the bill and the stock is put back."
            confirmLabel="Cancel sale"
            onConfirm={handleCancel}
            onClose={() => setConfirmCancel(false)}
        />

        <ReceiptDialog
            saleId={receiptSaleId}
            onClose={() => setReceiptSaleId(null)}
        />
      </>
  )
}

function Total({
                 label,
                 value,
                 bold,
               }

) {
  return (
      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
        <Typography variant={bold ? 'h6' : 'body2'} sx={{ fontWeight: bold ? 800 : 400 }}>
          {label}
        </Typography>
        <Typography variant={bold ? 'h6' : 'body2'} sx={{ fontWeight: bold ? 800 : 400 }}>
          {value}
        </Typography>
      </Box>
  )
}
