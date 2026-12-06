import { useState } from 'react'
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import PageHeader from '../../components/PageHeader'
import { useToast } from '../../components/Toast'
import {
  useAdjustStockMutation,
  useCreateBatchMutation,
  useGetBatchesQuery,
  useGetExpiredQuery,
  useGetLowStockQuery,
  useGetMedicinesQuery,
  useGetNearExpiryQuery,
  useGetStockViewQuery,
} from '../../services/api'

import { dateOnly, errorMessage, money, today } from '../../utils/format'

const ADJUSTMENT_TYPES = [
  { value: 'EXPIRED_WRITE_OFF', label: 'Expired - write off' },
  { value: 'DAMAGE_WRITE_OFF', label: 'Damaged - write off' },
  { value: 'ADJUSTMENT_OUT', label: 'Correction - reduce stock' },
  { value: 'ADJUSTMENT_IN', label: 'Correction - add stock' },
]

export default function StockPage() {
  const { notify } = useToast()
  const [tab, setTab] = useState(0)

  const { data: stock = [] } = useGetStockViewQuery()
  const { data: lowStock = [] } = useGetLowStockQuery()
  const { data: batches = [] } = useGetBatchesQuery()
  const { data: nearExpiry = [] } = useGetNearExpiryQuery(30)
  const { data: expired = [] } = useGetExpiredQuery()
  const { data: medicines = [] } = useGetMedicinesQuery()

  const [createBatch, { isLoading: creating }] = useCreateBatchMutation()
  const [adjustStock, { isLoading: adjusting }] = useAdjustStockMutation()

  const lowIds = new Set(lowStock.map((m) => m.medicineId))
  const todayDate = today()

  // Batch dialog
  const [batchOpen, setBatchOpen] = useState(false)
  const [medicineId, setMedicineId] = useState('')
  const [batchNumber, setBatchNumber] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [purchasePrice, setPurchasePrice] = useState('')
  const [sellingPrice, setSellingPrice] = useState('')

  // Adjustment dialog
  const [adjustBatch, setAdjustBatch] = useState(null)
  const [adjustType, setAdjustType] = useState('EXPIRED_WRITE_OFF')
  const [adjustQty, setAdjustQty] = useState('')
  const [adjustReason, setAdjustReason] = useState('')

  const handleCreateBatch = async () => {
    try {
      // New batches always start with zero stock. Stock is added by a GRN.
      await createBatch({
        medicineId,
        body: {
          batchNumber: batchNumber.trim(),
          expiryDate,
          purchasePrice: Number(purchasePrice),
          sellingPrice: Number(sellingPrice),
          quantityReceived: 0,
          quantityAvailable: 0,
        },
      }).unwrap()
      notify('Batch created. Receive stock into it with a GRN.')
      setBatchOpen(false)
      setBatchNumber('')
      setExpiryDate('')
      setPurchasePrice('')
      setSellingPrice('')
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  const handleAdjust = async () => {
    if (!adjustBatch) return
    try {
      await adjustStock({
        batchId: adjustBatch.batchId,
        body: {
          type: adjustType,
          quantity: Number(adjustQty),
          reason: adjustReason.trim(),
        },
      }).unwrap()
      notify('Stock adjusted')
      setAdjustBatch(null)
      setAdjustQty('')
      setAdjustReason('')
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  const renderBatchTable = (rows) => (
    <Paper sx={{ overflowX: 'auto' }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Medicine</TableCell>
            <TableCell>Batch</TableCell>
            <TableCell>Expiry</TableCell>
            <TableCell align="right">Purchase</TableCell>
            <TableCell align="right">Selling</TableCell>
            <TableCell align="right">Received</TableCell>
            <TableCell align="right">Available</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((b) => {
            const isExpired = b.expiryDate <= todayDate
            return (
              <TableRow key={b.batchId} hover>
                <TableCell>{b.medicine.medicineName}</TableCell>
                <TableCell>{b.batchNumber}</TableCell>
                <TableCell>
                  {dateOnly(b.expiryDate)}{' '}
                  {isExpired && <Chip size="small" color="error" label="Expired" />}
                </TableCell>
                <TableCell align="right">{money(b.purchasePrice)}</TableCell>
                <TableCell align="right">{money(b.sellingPrice)}</TableCell>
                <TableCell align="right">{b.quantityReceived}</TableCell>
                <TableCell align="right">{b.quantityAvailable}</TableCell>
                <TableCell align="right">
                  <Button
                    size="small"
                    disabled={b.quantityAvailable === 0 && !isExpired}
                    onClick={() => {
                      setAdjustBatch(b)
                      setAdjustType(
                        isExpired ? 'EXPIRED_WRITE_OFF' : 'DAMAGE_WRITE_OFF',
                      )
                      setAdjustQty(String(b.quantityAvailable))
                    }}
                  >
                    Adjust / write off
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={8} align="center">
                Nothing to show
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Paper>
  )

  return (
    <>
      <PageHeader
        title="Stock & Batches"
        subtitle="Expired batches are not counted as available stock"
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setBatchOpen(true)}>
            New batch
          </Button>
        }
      />

      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }} variant="scrollable">
        <Tab label="Stock levels" />
        <Tab label="All batches" />
        <Tab label={`Expiring soon (${nearExpiry.length})`} />
        <Tab label={`Expired (${expired.length})`} />
      </Tabs>

      {tab === 0 && (
        <Paper sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Medicine</TableCell>
                <TableCell align="right">Available</TableCell>
                <TableCell>Level</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {stock.map((row) => (
                <TableRow key={row.medicineId} hover>
                  <TableCell>{row.medicineName}</TableCell>
                  <TableCell align="right">{row.quantityAvailable}</TableCell>
                  <TableCell>
                    {lowIds.has(row.medicineId) ? (
                      <Chip size="small" color="warning" label="Low stock" />
                    ) : (
                      <Chip size="small" color="success" label="OK" />
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {stock.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} align="center">
                    No medicines yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      )}
      {tab === 1 && renderBatchTable(batches)}
      {tab === 2 && renderBatchTable(nearExpiry)}
      {tab === 3 && renderBatchTable(expired)}

      <Dialog open={batchOpen} onClose={() => setBatchOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>New batch</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 2 }}>
          <TextField
            sx={{ mt: 1 }}
            select
            label="Medicine"
            value={medicineId}
            onChange={(e) => setMedicineId(e.target.value)}
            required
          >
            {medicines.map((m) => (
              <MenuItem key={m.medicineId} value={m.medicineId}>
                {m.medicineName}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Batch number"
            value={batchNumber}
            onChange={(e) => setBatchNumber(e.target.value)}
            required
          />
          <TextField
            label="Expiry date"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: todayDate } }}
            required
          />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: '1fr 1fr' }}>
            <TextField
              label="Purchase price"
              type="number"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(e.target.value)}
              required
            />
            <TextField
              label="Selling price"
              type="number"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
              required
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBatchOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={
              creating ||
              !medicineId ||
              !batchNumber.trim() ||
              !expiryDate ||
              purchasePrice === '' ||
              sellingPrice === ''
            }
            onClick={handleCreateBatch}
          >
            Create batch
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(adjustBatch)} onClose={() => setAdjustBatch(null)} fullWidth maxWidth="xs">
        <DialogTitle>
          Adjust {adjustBatch?.medicine.medicineName} - {adjustBatch?.batchNumber}
        </DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 2 }}>
          <TextField
            sx={{ mt: 1 }}
            select
            label="Type"
            value={adjustType}
            onChange={(e) => setAdjustType(e.target.value)}
          >
            {ADJUSTMENT_TYPES.map((t) => (
              <MenuItem key={t.value} value={t.value}>
                {t.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Quantity"
            type="number"
            value={adjustQty}
            onChange={(e) => setAdjustQty(e.target.value)}
            helperText={`Currently available: ${adjustBatch?.quantityAvailable ?? 0}`}
            required
          />
          <TextField
            label="Reason"
            value={adjustReason}
            onChange={(e) => setAdjustReason(e.target.value)}
            required
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdjustBatch(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={adjusting || Number(adjustQty) <= 0 || !adjustReason.trim()}
            onClick={handleAdjust}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
