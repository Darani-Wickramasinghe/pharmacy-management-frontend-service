import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box,
  Button,
  Chip,
  InputAdornment,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import MedicationIcon from '@mui/icons-material/MedicationRounded'
import WarningIcon from '@mui/icons-material/WarningAmberRounded'
import EventBusyIcon from '@mui/icons-material/EventBusyRounded'
import DeleteSweepIcon from '@mui/icons-material/DeleteSweepRounded'
import PaymentsIcon from '@mui/icons-material/PaymentsRounded'
import LocalShippingIcon from '@mui/icons-material/LocalShippingRounded'
import SearchIcon from '@mui/icons-material/SearchRounded'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import EmptyRow from '../components/EmptyRow'
import { useAppSelector } from '../app/hooks'
import {
  useGetExpiredQuery,
  useGetLowStockQuery,
  useGetMedicinesQuery,
  useGetNearExpiryQuery,
  useGetStockViewQuery,
  usePosSearchQuery,
} from '../services/api'
import {
  useGetPurchaseOrdersQuery,
  useGetSalesSummaryQuery,
} from '../services/adminApi'
import { dateOnly, money, today } from '../utils/format'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { role, username } = useAppSelector((s) => s.auth)
  const isAdmin = role === 'ADMIN'

  const { data: medicines = [] } = useGetMedicinesQuery()
  const { data: lowStock = [] } = useGetLowStockQuery()
  const { data: nearExpiry = [] } = useGetNearExpiryQuery(30)
  const { data: expired = [] } = useGetExpiredQuery()
  const { data: stock = [] } = useGetStockViewQuery()
  const { data: orders = [] } = useGetPurchaseOrdersQuery()
  const { data: todaySales } = useGetSalesSummaryQuery(
    { startDate: today(), endDate: today(), groupBy: 'DAY' },
    { skip: !isAdmin },
  )

  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])
  const { data: found = [], isFetching } = usePosSearchQuery(debounced, {
    skip: debounced.length < 2,
  })

  const stockByMedicine = new Map(stock.map((r) => [r.medicineId, r.quantityAvailable]))
  const awaiting = orders.filter(
    (o) => o.status === 'ACCEPTED' || o.status === 'PARTIALLY_RECEIVED',
  ).length

  return (
    <>
      <PageHeader
        title={`Hello, ${username}`}
        subtitle={isAdmin ? 'Here is how the pharmacy is doing' : 'Stock alerts and quick medicine lookup'}
      />

      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', xl: 'repeat(3, 1fr)' },
          mb: 3,
        }}
      >
        <StatCard
          label="Total medicines"
          value={medicines.length}
          icon={<MedicationIcon />}
          color="#0b6fb8"
          onClick={() => navigate('/medicines')}
        />
        <StatCard
          label="Low stock items"
          value={lowStock.length}
          icon={<WarningIcon />}
          color="#f59e0b"
          onClick={() => navigate('/stock')}
        />
        <StatCard
          label="Expiring in 30 days"
          value={nearExpiry.length}
          icon={<EventBusyIcon />}
          color="#ea580c"
          onClick={() => navigate('/stock')}
        />
        <StatCard
          label="Expired, still in stock"
          value={expired.length}
          icon={<DeleteSweepIcon />}
          color="#e11d48"
          hint={expired.length > 0 ? 'Write these off' : undefined}
          onClick={() => navigate('/stock')}
        />
        <StatCard
          label="Orders awaiting delivery"
          value={awaiting}
          icon={<LocalShippingIcon />}
          color="#0ea5a4"
          onClick={() => navigate('/purchase-orders')}
        />
        {isAdmin && (
          <StatCard
            label="Today's sales (net)"
            value={money(todaySales?.netSales ?? 0)}
            icon={<PaymentsIcon />}
            color="#16a34a"
            hint={`${todaySales?.totalSales ?? 0} sales`}
            onClick={() => navigate('/reports')}
          />
        )}
      </Box>

      <Paper sx={{ p: 2.5, mb: 3 }}>
        <TextField
          fullWidth
          placeholder="Search a medicine to check stock and price"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            },
          }}
          helperText={isFetching ? 'Searching...' : ' '}
        />
        {debounced.length >= 2 && (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Medicine</TableCell>
                <TableCell align="right">In stock</TableCell>
                <TableCell align="right">Price</TableCell>
                <TableCell>Next batch expires</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {found.map((m) => (
                <TableRow key={m.medicineId}>
                  <TableCell>
                    <Typography sx={{ fontWeight: 600 }}>{m.medicineName}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {m.genericName}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Chip
                      size="small"
                      label={m.availableQuantity}
                      color={m.availableQuantity > 0 ? 'success' : 'error'}
                    />
                  </TableCell>
                  <TableCell align="right">{m.sellingPrice == null ? '-' : money(m.sellingPrice)}</TableCell>
                  <TableCell>{m.nextBatchExpiryDate ? dateOnly(m.nextBatchExpiryDate) : '-'}</TableCell>
                </TableRow>
              ))}
              {!isFetching && found.length === 0 && <EmptyRow colSpan={4} text="No medicine found" />}
            </TableBody>
          </Table>
        )}
      </Paper>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' } }}>
        <Paper sx={{ p: 2.5, overflowX: 'auto' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="h6">Low stock alerts</Typography>
            <Button size="small" onClick={() => navigate('/purchase-orders')}>
              Order medicines
            </Button>
          </Box>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Medicine</TableCell>
                <TableCell align="right">In stock</TableCell>
                <TableCell align="right">Reorder at</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {lowStock.map((m) => (
                <TableRow key={m.medicineId}>
                  <TableCell>{m.medicineName}</TableCell>
                  <TableCell align="right">{stockByMedicine.get(m.medicineId) ?? 0}</TableCell>
                  <TableCell align="right">{m.reorderLevel}</TableCell>
                </TableRow>
              ))}
              {lowStock.length === 0 && <EmptyRow colSpan={3} text="No alerts" />}
            </TableBody>
          </Table>
        </Paper>

        <Paper sx={{ p: 2.5, overflowX: 'auto' }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Expiry alerts (next 30 days)
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Medicine</TableCell>
                <TableCell>Batch</TableCell>
                <TableCell>Expires</TableCell>
                <TableCell align="right">Qty</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {nearExpiry.map((b) => (
                <TableRow key={b.batchId}>
                  <TableCell>{b.medicine.medicineName}</TableCell>
                  <TableCell>{b.batchNumber}</TableCell>
                  <TableCell>{dateOnly(b.expiryDate)}</TableCell>
                  <TableCell align="right">{b.quantityAvailable}</TableCell>
                </TableRow>
              ))}
              {nearExpiry.length === 0 && <EmptyRow colSpan={4} text="No alerts" />}
            </TableBody>
          </Table>
        </Paper>
      </Box>
    </>
  )
}
