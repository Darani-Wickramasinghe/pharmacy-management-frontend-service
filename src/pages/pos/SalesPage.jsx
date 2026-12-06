import { useState } from 'react'
import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import PageHeader from '../../components/PageHeader'
import StatusChip from '../../components/StatusChip'
import ReceiptDialog from '../../components/ReceiptDialog'
import ConfirmDialog from '../../components/ConfirmDialog'
import { useToast } from '../../components/Toast'
import { useAppSelector } from '../../app/hooks'
import {
  useCreateReturnMutation,
  useDeleteSaleMutation,
  useGetAllSalesQuery,
  useGetMyDailyIncomeQuery,
  useGetReceiptQuery,
} from '../../services/api'

import { dateTime, errorMessage, money } from '../../utils/format'

export default function SalesPage() {
  const { notify } = useToast()
  const role = useAppSelector((s) => s.auth.role)

  const { data: sales = [], isLoading } = useGetAllSalesQuery()
  const { data: income } = useGetMyDailyIncomeQuery(undefined, {
    skip: role !== 'CASHIER' && role !== 'ADMIN',
  })
  const [deleteSale] = useDeleteSaleMutation()

  const [receiptId, setReceiptId] = useState(null)
  const [returnSale, setReturnSale] = useState(null)
  const [cancelId, setCancelId] = useState(null)

  const sorted = [...sales].sort((a, b) =>
    b.saleDate.localeCompare(a.saleDate),
  )

  return (
    <>
      <PageHeader
        title="Sales"
        subtitle={
          role === 'CASHIER'
            ? 'Your sales. Receipts and returns are done here.'
            : 'All sales'
        }
      />

      {income && (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, mb: 3 }}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" variant="body2">
                Your income today
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                {money(income.totalIncome)}
              </Typography>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography color="text.secondary" variant="body2">
                Your completed sales today
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                {income.salesCount}
              </Typography>
            </CardContent>
          </Card>
        </Box>
      )}

      <Paper sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Invoice</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sorted.map((sale) => (
              <TableRow key={sale.saleId} hover>
                <TableCell>{dateTime(sale.saleDate)}</TableCell>
                <TableCell>{sale.invoiceNumber}</TableCell>
                <TableCell align="right">{money(sale.totalAmount)}</TableCell>
                <TableCell>
                  <StatusChip status={sale.status} />
                </TableCell>
                <TableCell align="right">
                  {sale.status === 'COMPLETED' ? (
                    <>
                      <Button size="small" onClick={() => setReceiptId(sale.saleId)}>
                        Receipt
                      </Button>
                      <Button size="small" onClick={() => setReturnSale(sale)}>
                        Return
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="small"
                      color="error"
                      onClick={() => setCancelId(sale.saleId)}
                    >
                      Cancel
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && sorted.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  No sales yet
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      <ReceiptDialog saleId={receiptId} onClose={() => setReceiptId(null)} />
      <ReturnDialog sale={returnSale} onClose={() => setReturnSale(null)} />

      <ConfirmDialog
        open={Boolean(cancelId)}
        title="Cancel this unpaid sale?"
        message="The items are removed and the stock is put back."
        confirmLabel="Cancel sale"
        onConfirm={async () => {
          if (!cancelId) return
          try {
            await deleteSale(cancelId).unwrap()
            notify('Sale cancelled', 'info')
          } catch (error) {
            notify(errorMessage(error), 'error')
          }
        }}
        onClose={() => setCancelId(null)}
      />
    </>
  )
}

function ReturnDialog({
  sale,
  onClose,
}

) {
  const { notify } = useToast()
  const { data } = useGetReceiptQuery(sale?.saleId ?? '', { skip: !sale })
  const [createReturn, { isLoading }] = useCreateReturnMutation()
  const [quantities, setQuantities] = useState({})
  const [reason, setReason] = useState('')

  const handleReturn = async (saleItemId) => {
    const quantity = quantities[saleItemId] ?? 1
    try {
      await createReturn({ saleItemId, quantity, reason }).unwrap()
      notify('Return recorded and stock updated')
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  return (
    <Dialog open={Boolean(sale)} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Return medicine - {sale?.invoiceNumber}</DialogTitle>
      <DialogContent>
        <TextField
          fullWidth
          label="Reason (optional)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          sx={{ my: 2 }}
        />
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Medicine</TableCell>
              <TableCell align="right">Sold</TableCell>
              <TableCell width={120}>Return qty</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {data?.items.map((item) => (
              <TableRow key={item.saleItemId}>
                <TableCell>
                  {item.medicine.medicineName}
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    Batch {item.batch.batchNumber}
                  </Typography>
                </TableCell>
                <TableCell align="right">{item.quantity}</TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    type="number"
                    value={quantities[item.saleItemId] ?? 1}
                    onChange={(e) =>
                      setQuantities((q) => ({
                        ...q,
                        [item.saleItemId]: Number(e.target.value),
                      }))
                    }
                    slotProps={{ htmlInput: { min: 1, max: item.quantity } }}
                  />
                </TableCell>
                <TableCell align="right">
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={isLoading}
                    onClick={() => handleReturn(item.saleItemId)}
                  >
                    Return
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  )
}
