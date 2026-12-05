import { TableCell, TableRow, Typography } from '@mui/material'

// A full-width "nothing here" row for tables.
export default function EmptyRow({
  colSpan,
  text = 'Nothing to show yet',
}

) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan} align="center" sx={{ py: 5 }}>
        <Typography color="text.secondary">{text}</Typography>
      </TableCell>
    </TableRow>
  )
}
