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
import { useToast } from '../../components/Toast'
import {
  useAcceptSupplierOrderMutation,
  useGetSupplierOrdersQuery,
  useProvideSupplierInvoiceMutation,
  useRejectSupplierOrderMutation,
} from '../../services/api'

import { dateOnly, dateTime, errorMessage, money, today } from '../../utils/format'

const INVOICE_STATUSES = ['ACCEPTED', 'PARTIALLY_RECEIVED', 'RECEIVED']

export default function SupplierOrdersPage() {
  const { notify } = useToast()
  const { data: orders = [], isLoading } = useGetSupplierOrdersQuery()
  const [accept] = useAcceptSupplierOrderMutation()
  const [reject, { isLoading: rejecting }] = useRejectSupplierOrderMutation()
  const [provideInvoice, { isLoading: invoicing }] =
    useProvideSupplierInvoiceMutation()

  const [rejectOrder, setRejectOrder] = useState(null)
  const [reason, setReason] = useState('')
  const [invoiceOrder, setInvoiceOrder] = useState(null)
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [invoiceAmount, setInvoiceAmount] = useState('')
  const [invoiceDate, setInvoiceDate] = useState(today())

  const handleAccept = async (order) => {
    try {
      await accept(order.purchaseOrderId).unwrap()
      notify(`Order ${order.orderNumber} accepted`)
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  const handleReject = async () => {
    if (!rejectOrder) return
    try {
      await reject({ id: rejectOrder.purchaseOrderId, reason }).unwrap()
      notify(`Order ${rejectOrder.orderNumber} rejected`, 'info')
      setRejectOrder(null)
      setReason('')
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  const openInvoice = (order) => {
    setInvoiceOrder(order)
    setInvoiceNumber(order.invoiceNumber ?? '')
    setInvoiceAmount(String(order.invoiceAmount ?? order.totalAmount))
    setInvoiceDate(order.invoiceDate ?? today())
  }

  const handleInvoice = async () => {
    if (!invoiceOrder) return
    try {
      await provideInvoice({
        id: invoiceOrder.purchaseOrderId,
        invoiceNumber,
        invoiceAmount: Number(invoiceAmount),
        invoiceDate,
      }).unwrap()
      notify('Invoice sent to the pharmacy')
      setInvoiceOrder(null)
    } catch (error) {
      notify(errorMessage(error), 'error')
    }
  }

  return (
    <>
      <PageHeader
        title="Purchase orders"
        subtitle="Orders sent to you by the pharmacy"
      />

      <Box sx={{ display: 'grid', gap: 2 }}>
        {orders.map((order) => (
          <Card key={order.purchaseOrderId}>
            <CardContent>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 1,
                  mb: 1,
                }}
              >
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {order.orderNumber}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Ordered {dateTime(order.orderDate)}
                    {order.expectedDate &&
                      ` - expected ${dateOnly(order.expectedDate)}`}
                  </Typography>
                </Box>
                <StatusChip status={order.status} />
              </Box>

              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Medicine</TableCell>
                    <TableCell align="right">Quantity</TableCell>
                    <TableCell align="right">Unit price</TableCell>
                    <TableCell align="right">Total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {order.items.map((item) => (
                    <TableRow key={item.medicineId}>
                      <TableCell>{item.medicineName}</TableCell>
                      <TableCell align="right">{item.quantity}</TableCell>
                      <TableCell align="right">{money(item.unitPrice)}</TableCell>
                      <TableCell align="right">{money(item.totalPrice)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Typography align="right" sx={{ fontWeight: 700, mt: 1 }}>
                Order total: {money(order.totalAmount)}
              </Typography>

              {order.responseNote && (
                <Typography variant="body2" color="text.secondary">
                  Your note: {order.responseNote}
                </Typography>
              )}
              {order.invoiceNumber && (
                <Typography variant="body2" color="text.secondary">
                  Invoice {order.invoiceNumber} - {money(order.invoiceAmount)} -{' '}
                  {dateOnly(order.invoiceDate)}
                </Typography>
              )}

              <Box sx={{ display: 'flex', gap: 1, mt: 2, justifyContent: 'flex-end' }}>
                {order.status === 'SENT' && (
                  <>
                    <Button color="error" onClick={() => setRejectOrder(order)}>
                      Reject
                    </Button>
                    <Button variant="contained" onClick={() => handleAccept(order)}>
                      Accept
                    </Button>
                  </>
                )}
                {INVOICE_STATUSES.includes(order.status) && (
                  <Button variant="outlined" onClick={() => openInvoice(order)}>
                    {order.invoiceNumber ? 'Update invoice' : 'Provide invoice'}
                  </Button>
                )}
              </Box>
            </CardContent>
          </Card>
        ))}

        {!isLoading && orders.length === 0 && (
          <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
            No purchase orders yet
          </Typography>
        )}
      </Box>

      <Dialog open={Boolean(rejectOrder)} onClose={() => setRejectOrder(null)} fullWidth maxWidth="sm">
        <DialogTitle>Reject {rejectOrder?.orderNumber}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            sx={{ mt: 1 }}
            required
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectOrder(null)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            disabled={!reason.trim() || rejecting}
            onClick={handleReject}
          >
            Reject order
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(invoiceOrder)} onClose={() => setInvoiceOrder(null)} fullWidth maxWidth="xs">
        <DialogTitle>Invoice for {invoiceOrder?.orderNumber}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: 2 }}>
          <TextField
            label="Invoice number"
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value)}
            sx={{ mt: 1 }}
            required
          />
          <TextField
            label="Invoice amount"
            type="number"
            value={invoiceAmount}
            onChange={(e) => setInvoiceAmount(e.target.value)}
            required
          />
          <TextField
            label="Invoice date"
            type="date"
            value={invoiceDate}
            onChange={(e) => setInvoiceDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            required
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInvoiceOrder(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!invoiceNumber.trim() || invoiceAmount === '' || invoicing}
            onClick={handleInvoice}
          >
            Send invoice
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
