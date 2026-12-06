import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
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
  Typography,
} from '@mui/material'
import PrintIcon from '@mui/icons-material/PrintRounded'
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdfRounded'
import TableViewIcon from '@mui/icons-material/TableViewRounded'
import PlayArrowIcon from '@mui/icons-material/PlayArrowRounded'
import PageHeader from '../../components/PageHeader'
import EmptyRow from '../../components/EmptyRow'
import { useToast } from '../../components/Toast'
import { APP_NAME } from '../../config'
import {
  useLazyGetExpiryReportQuery,
  useLazyGetProfitIncomeQuery,
  useLazyGetPurchaseReportQuery,
  useLazyGetSalesSummaryQuery,
  useLazyGetStockReportQuery,
} from '../../services/adminApi'
import { exportCsv, exportPdf, } from '../../utils/exportReport'
import { dateOnly, errorMessage, money } from '../../utils/format'

const TABS = [
  { kind: 'sales', label: 'Sales' },
  { kind: 'profit', label: 'Profit & income' },
  { kind: 'stock', label: 'Stock' },
  { kind: 'purchases', label: 'Purchases' },
  { kind: 'expiry', label: 'Expiry' },
]

function iso(date) {
  return date.toISOString().slice(0, 10)
}

function monthStart() {
  const d = new Date()
  return iso(new Date(d.getFullYear(), d.getMonth(), 1))
}

export default function ReportsPage() {
  const { notify } = useToast()
  const [kind, setKind] = useState('sales')
  const [startDate, setStartDate] = useState(monthStart())
  const [endDate, setEndDate] = useState(iso(new Date()))
  const [groupBy, setGroupBy] = useState('DAY')
  const [days, setDays] = useState('30')
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)

  const [getSales] = useLazyGetSalesSummaryQuery()
  const [getProfit] = useLazyGetProfitIncomeQuery()
  const [getStock] = useLazyGetStockReportQuery()
  const [getPurchases] = useLazyGetPurchaseReportQuery()
  const [getExpiry] = useLazyGetExpiryReportQuery()

  const needsDates = kind === 'sales' || kind === 'profit' || kind === 'purchases'
  const range = `${dateOnly(startDate)} to ${dateOnly(endDate)}`

  const generate = async () => {
    setLoading(true)
    setReport(null)
    try {
      switch (kind) {
        case 'sales': {
          const r = await getSales({ startDate, endDate, groupBy }).unwrap()
          setReport({
            title: `Sales report (${groupBy === 'MONTH' ? 'monthly' : 'daily'})`,
            subtitle: range,
            summary: [
              { label: 'Completed sales', value: String(r.totalSales) },
              { label: 'Gross sales', value: money(r.grossSales) },
              { label: 'Returns', value: money(r.returnsAmount) },
              { label: 'Net sales', value: money(r.netSales) },
            ],
            columns: ['Period', 'Sales', 'Gross sales', 'Returns', 'Net sales'],
            rows: r.rows.map((row) => [
              row.period,
              row.salesCount,
              money(row.grossSales),
              money(row.returnsAmount),
              money(row.netSales),
            ]),
          })
          break
        }
        case 'profit': {
          const r = await getProfit({ startDate, endDate }).unwrap()
          setReport({
            title: 'Profit and income report',
            subtitle: `${range} (returns subtracted)`,
            summary: [
              { label: 'Revenue', value: money(r.totalRevenue) },
              { label: 'Cost of goods sold', value: money(r.totalCost) },
              { label: 'Gross profit', value: money(r.grossProfit) },
              { label: 'Profit margin', value: `${Number(r.profitMargin).toFixed(2)}%` },
            ],
            columns: ['Measure', 'Amount'],
            rows: [
              ['Revenue', money(r.totalRevenue)],
              ['Cost of goods sold', money(r.totalCost)],
              ['Gross profit', money(r.grossProfit)],
              ['Profit margin', `${Number(r.profitMargin).toFixed(2)}%`],
            ],
          })
          break
        }
        case 'stock': {
          const r = await getStock().unwrap()
          setReport({
            title: 'Stock report',
            subtitle: `As of ${dateOnly(r.asOf)}`,
            summary: [
              { label: 'Medicines', value: String(r.medicineCount) },
              { label: 'Low stock', value: String(r.lowStockCount) },
              { label: 'Stock value', value: money(r.totalStockValue) },
              { label: 'Expired stock value', value: money(r.expiredStockValue) },
            ],
            columns: ['Medicine', 'Sellable', 'Expired', 'Reorder level', 'Level', 'Value'],
            rows: r.rows.map((row) => [
              row.medicineName,
              row.sellableQuantity,
              row.expiredQuantity,
              row.reorderLevel,
              row.lowStock ? 'LOW' : 'OK',
              money(row.stockValue),
            ]),
          })
          break
        }
        case 'purchases': {
          const r = await getPurchases({ startDate, endDate }).unwrap()
          const orderCounts = Object.entries(r.purchaseOrdersByStatus)
            .map(([status, count]) => `${status.replace(/_/g, ' ')}: ${count}`)
            .join(', ')
          setReport({
            title: 'Purchase report',
            subtitle: range,
            summary: [
              { label: 'GRNs received', value: String(r.grnCount) },
              { label: 'Total purchased', value: money(r.totalPurchased) },
              { label: 'Purchase orders', value: orderCounts || 'None' },
            ],
            columns: ['Supplier', 'GRNs', 'Total purchased'],
            rows: r.suppliers.map((s) => [s.supplierName, s.grnCount, money(s.totalAmount)]),
          })
          break
        }
        case 'expiry': {
          const r = await getExpiry(Number(days)).unwrap()
          setReport({
            title: 'Expiry report',
            subtitle: `As of ${dateOnly(r.asOf)}, looking ${r.days} days ahead`,
            summary: [
              { label: 'Expired batches', value: String(r.expiredBatchCount) },
              { label: 'Expired value', value: money(r.expiredValue) },
              { label: 'Expiring soon', value: String(r.nearExpiryBatchCount) },
              { label: 'Expiring soon value', value: money(r.nearExpiryValue) },
            ],
            columns: ['Status', 'Medicine', 'Batch', 'Expiry', 'Days left', 'Qty', 'Value at risk'],
            rows: [
              ...r.expired.map((row) => [
                'EXPIRED',
                row.medicineName,
                row.batchNumber,
                dateOnly(row.expiryDate),
                row.daysToExpiry,
                row.quantityAvailable,
                money(row.valueAtRisk),
              ]),
              ...r.nearExpiry.map((row) => [
                'EXPIRING',
                row.medicineName,
                row.batchNumber,
                dateOnly(row.expiryDate),
                row.daysToExpiry,
                row.quantityAvailable,
                money(row.valueAtRisk),
              ]),
            ],
          })
          break
        }
      }
    } catch (error) {
      notify(errorMessage(error), 'error')
    } finally {
      setLoading(false)
    }
  }

  const handlePdf = async () => {
    if (!report) return
    setExporting(true)
    try {
      await exportPdf(report, APP_NAME)
    } catch {
      notify('Could not create the PDF', 'error')
    } finally {
      setExporting(false)
    }
  }

  const invalidRange = needsDates && (!startDate || !endDate || startDate > endDate)

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Generate, print or download management reports"
      />

      <Tabs
        value={kind}
        onChange={(_e, v) => {
          setKind(v)
          setReport(null)
        }}
        variant="scrollable"
        sx={{ mb: 2 }}
      >
        {TABS.map((t) => (
          <Tab key={t.kind} value={t.kind} label={t.label} />
        ))}
      </Tabs>

      <Paper sx={{ p: 2.5, mb: 3 }} className="no-print">
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          {needsDates && (
            <>
              <TextField
                size="small"
                type="date"
                label="From"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                size="small"
                type="date"
                label="To"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </>
          )}
          {kind === 'sales' && (
            <TextField
              select
              size="small"
              label="Group by"
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value)}
              sx={{ minWidth: 140 }}
            >
              <MenuItem value="DAY">Day</MenuItem>
              <MenuItem value="MONTH">Month</MenuItem>
            </TextField>
          )}
          {kind === 'expiry' && (
            <TextField
              select
              size="small"
              label="Look ahead"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              sx={{ minWidth: 160 }}
            >
              {['30', '60', '90', '180'].map((d) => (
                <MenuItem key={d} value={d}>
                  {d} days
                </MenuItem>
              ))}
            </TextField>
          )}
          <Button
            variant="contained"
            startIcon={<PlayArrowIcon />}
            disabled={loading || invalidRange}
            onClick={generate}
          >
            Generate report
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          <Button
            startIcon={<PrintIcon />}
            disabled={!report}
            onClick={() => window.print()}
          >
            Print
          </Button>
          <Button
            startIcon={<TableViewIcon />}
            disabled={!report}
            onClick={() => report && exportCsv(report)}
          >
            CSV
          </Button>
          <Button
            startIcon={<PictureAsPdfIcon />}
            disabled={!report || exporting}
            onClick={handlePdf}
          >
            Download PDF
          </Button>
        </Box>
        {invalidRange && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            Choose a start date that is not after the end date.
          </Alert>
        )}
      </Paper>

      {loading && (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      )}

      {!loading && !report && (
        <Typography color="text.secondary" align="center" sx={{ py: 6 }}>
          Pick the options above and press Generate report.
        </Typography>
      )}

      {report && (
        <Box id="report-print">
          <Typography variant="h6">{report.title}</Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            {APP_NAME} - {report.subtitle}
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
              mb: 3,
            }}
          >
            {report.summary.map((s) => (
              <Card key={s.label} sx={{ p: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  {s.label}
                </Typography>
                <Typography variant="h6">{s.value}</Typography>
              </Card>
            ))}
          </Box>

          <Paper sx={{ overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {report.columns.map((c) => (
                    <TableCell key={c}>{c}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {report.rows.map((row, index) => (
                  <TableRow key={index} hover>
                    {row.map((cell, cellIndex) => (
                      <TableCell key={cellIndex}>{cell}</TableCell>
                    ))}
                  </TableRow>
                ))}
                {report.rows.length === 0 && (
                  <EmptyRow colSpan={report.columns.length} text="No data for this report" />
                )}
              </TableBody>
            </Table>
          </Paper>
        </Box>
      )}
    </>
  )
}
