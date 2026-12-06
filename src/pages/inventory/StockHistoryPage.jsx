import { useMemo, useState } from 'react'
import {
  Box,
  Chip,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import PageHeader from '../../components/PageHeader'
import EmptyRow from '../../components/EmptyRow'
import { useGetStockTransactionsQuery } from '../../services/adminApi'
import { dateTime } from '../../utils/format'

// Stock goes UP for these types and DOWN for the others.
const INBOUND = new Set(['GRN', 'SALE_RETURN', 'SALE_REVERSAL', 'ADJUSTMENT_IN'])

const TYPE_LABEL = {
  GRN: 'Goods received',
  SALE: 'Sale',
  SALE_RETURN: 'Sales return',
  SALE_REVERSAL: 'Sale cancelled',
  GRN_REVERSAL: 'GRN item removed',
  ADJUSTMENT_IN: 'Adjustment (+)',
  ADJUSTMENT_OUT: 'Adjustment (-)',
  EXPIRED_WRITE_OFF: 'Expired write-off',
  DAMAGE_WRITE_OFF: 'Damage write-off',
}

export default function StockHistoryPage() {
  const { data: transactions = [], isLoading } = useGetStockTransactionsQuery()
  const [type, setType] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(15)

  const types = useMemo(
    () => ['ALL', ...new Set(transactions.map((t) => t.transactionType))],
    [transactions],
  )

  const filtered = useMemo(
    () =>
      transactions
        .filter((t) => type === 'ALL' || t.transactionType === type)
        .filter((t) =>
          `${t.medicine.medicineName} ${t.batch.batchNumber}`
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
        .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate)),
    [transactions, type, search],
  )

  const visible = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)

  return (
    <>
      <PageHeader
        title="Stock history"
        subtitle="Every unit that came in or went out, and who did it"
      />

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
        <TextField
          size="small"
          label="Search medicine or batch"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(0)
          }}
          sx={{ width: { xs: '100%', sm: 300 } }}
        />
        <TextField
          select
          size="small"
          label="Type"
          value={type}
          onChange={(e) => {
            setType(e.target.value)
            setPage(0)
          }}
          sx={{ minWidth: 220 }}
        >
          {types.map((t) => (
            <MenuItem key={t} value={t}>
              {t === 'ALL' ? 'All movements' : (TYPE_LABEL[t] ?? t)}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      <Paper sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>When</TableCell>
              <TableCell>Medicine</TableCell>
              <TableCell>Batch</TableCell>
              <TableCell>Type</TableCell>
              <TableCell align="right">Quantity</TableCell>
              <TableCell>By</TableCell>
              <TableCell>Remarks</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.map((t) => {
              const inbound = INBOUND.has(t.transactionType)
              return (
                <TableRow key={t.transactionId} hover>
                  <TableCell>{dateTime(t.transactionDate)}</TableCell>
                  <TableCell>{t.medicine.medicineName}</TableCell>
                  <TableCell>{t.batch.batchNumber}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={inbound ? 'success' : 'warning'}
                      variant="outlined"
                      label={TYPE_LABEL[t.transactionType] ?? t.transactionType}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Typography
                      component="span"
                      sx={{ fontWeight: 700, color: inbound ? 'success.main' : 'warning.dark' }}
                    >
                      {inbound ? '+' : '-'}
                      {t.quantity}
                    </Typography>
                  </TableCell>
                  <TableCell>{t.performedBy?.username ?? '-'}</TableCell>
                  <TableCell>{t.remarks ?? '-'}</TableCell>
                </TableRow>
              )
            })}
            {!isLoading && filtered.length === 0 && (
              <EmptyRow colSpan={7} text="No stock movements yet" />
            )}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={filtered.length}
          page={page}
          onPageChange={(_e, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(Number(e.target.value))
            setPage(0)
          }}
          rowsPerPageOptions={[15, 30, 60]}
        />
      </Paper>
    </>
  )
}
