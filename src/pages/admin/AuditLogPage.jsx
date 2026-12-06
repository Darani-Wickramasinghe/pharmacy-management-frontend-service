import { useMemo, useState } from 'react'
import {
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
  Box,
} from '@mui/material'
import PageHeader from '../../components/PageHeader'
import EmptyRow from '../../components/EmptyRow'
import { useGetAuditLogsQuery } from '../../services/adminApi'
import { dateTime } from '../../utils/format'

export default function AuditLogPage() {
  const { data: logs = [], isLoading } = useGetAuditLogsQuery()
  const [action, setAction] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(15)

  const actions = useMemo(
    () => ['ALL', ...new Set(logs.map((l) => l.action))],
    [logs],
  )

  const filtered = useMemo(
    () =>
      logs
        .filter((l) => action === 'ALL' || l.action === action)
        .filter((l) => {
          const text = `${l.user?.username ?? ''} ${l.details ?? ''} ${l.entityName ?? ''}`
          return text.toLowerCase().includes(search.toLowerCase())
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [logs, action, search],
  )

  const visible = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)

  return (
    <>
      <PageHeader
        title="Audit log"
        subtitle="Logins, password resets, purchase orders and supplier changes"
      />

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
        <TextField
          size="small"
          label="Search user or details"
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
          label="Action"
          value={action}
          onChange={(e) => {
            setAction(e.target.value)
            setPage(0)
          }}
          sx={{ minWidth: 240 }}
        >
          {actions.map((a) => (
            <MenuItem key={a} value={a}>
              {a === 'ALL' ? 'All actions' : a.replace(/_/g, ' ')}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      <Paper sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>When</TableCell>
              <TableCell>User</TableCell>
              <TableCell>Action</TableCell>
              <TableCell>Record</TableCell>
              <TableCell>Details</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.map((l) => (
              <TableRow key={l.auditLogId} hover>
                <TableCell>{dateTime(l.createdAt)}</TableCell>
                <TableCell>{l.user?.username ?? '-'}</TableCell>
                <TableCell>
                  <Chip size="small" variant="outlined" label={l.action.replace(/_/g, ' ')} />
                </TableCell>
                <TableCell>{l.entityName ?? '-'}</TableCell>
                <TableCell>{l.details ?? '-'}</TableCell>
              </TableRow>
            ))}
            {!isLoading && filtered.length === 0 && <EmptyRow colSpan={5} text="No entries" />}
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
