import { Fragment } from 'react'
import {
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    Typography,
} from '@mui/material'
import PrintIcon from '@mui/icons-material/Print'
import {
    APP_NAME,
    PHARMACY_ADDRESS,
    PHARMACY_PHONE,
    RECEIPT_FOOTER_LINE,
    RECEIPT_POLICY_LINES,
    RECEIPT_WIDTH_MM,
} from '../config'
import { useGetReceiptQuery } from '../services/api'

import { errorMessage } from '../utils/format'
import { loadReceiptExtra } from '../utils/receiptExtra'

const SERIF = '"Times New Roman", Times, serif'
const SANS = 'Arial, Helvetica, sans-serif'

const amount = (value) =>
    Number(value ?? 0).toFixed(2)

function formatDate(value) {
    return new Date(value).toLocaleDateString('en-GB') // 06/11/2026
}

function formatTime(value) {
    return new Date(value)
        .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
        .toLowerCase() // 12:27 pm
}

function groupLines(items) {
    const lines = new Map()
    items.forEach((item) => {
        const key = item.lineGroupId ?? item.saleItemId
        const line = lines.get(key)
        if (line) line.rows.push(item)
        else
            lines.set(key, { name: item.medicine.medicineName, rows: [item] })
    })
    return [...lines.values()]
}

export default function ReceiptDialog({
                                          saleId,
                                          onClose,
                                      }

) {
    const { data, isFetching, error } = useGetReceiptQuery(saleId ?? '', {
        skip: !saleId,
    })

    const lines = data ? groupLines(data.items) : []
    const payment = data?.payments[0]
    const isCash = (payment?.paymentMethod ?? 'CASH').toUpperCase() === 'CASH'
    const extra = saleId ? loadReceiptExtra(saleId) : null
    const cashier = data?.sale?.cashier?.username

    const tendered = extra?.tendered ?? payment?.amount ?? 0
    const balance = extra?.change ?? Math.max(tendered - (data?.sale.totalAmount ?? 0), 0)

    const itemCount = lines.length

    return (
        <Dialog open={Boolean(saleId)} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogContent sx={{ bgcolor: '#f3f8fc' }}>
                {isFetching && <CircularProgress />}
                {error && <Typography color="error">{errorMessage(error)}</Typography>}

                {data && (
                    <Box
                        id="receipt-print"
                        sx={{
                            bgcolor: '#fff',
                            color: '#000',
                            mx: 'auto',
                            p: '8mm',
                            width: `${RECEIPT_WIDTH_MM}mm`,
                            maxWidth: '100%',
                            boxSizing: 'border-box',
                            fontFamily: SERIF,
                            fontSize: '13px',
                            lineHeight: 1.35,
                        }}
                    >
                        {/* ---- Header ---- */}
                        <Typography
                            sx={{
                                fontFamily: SERIF,
                                fontWeight: 800,
                                fontSize: '26px',
                                textAlign: 'center',
                                textTransform: 'uppercase',
                                lineHeight: 1.1,
                            }}
                        >
                            {APP_NAME}
                        </Typography>
                        {PHARMACY_ADDRESS && (
                            <Typography
                                sx={{ fontFamily: SERIF, textAlign: 'center', textTransform: 'uppercase', mt: 0.5 }}
                            >
                                {PHARMACY_ADDRESS}
                            </Typography>
                        )}
                        {PHARMACY_PHONE && (
                            <Typography sx={{ fontFamily: SERIF, textAlign: 'center' }}>
                                TP: {PHARMACY_PHONE}
                            </Typography>
                        )}

                        <Typography
                            sx={{
                                fontFamily: SERIF,
                                fontWeight: 800,
                                textAlign: 'center',
                                textDecoration: 'underline',
                                fontSize: '17px',
                                mt: 1.5,
                                mb: 1.5,
                            }}
                        >
                            INVOICE
                        </Typography>

                        {/* ---- Invoice details ---- */}
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: '1.1fr 1fr',
                                columnGap: 2,
                                rowGap: 0.25,
                                fontFamily: SERIF,
                            }}
                        >
                            <Box>Date : {formatDate(data.sale.saleDate)}</Box>
                            <Box>Invoice # : {data.sale.invoiceNumber}</Box>
                            <Box>Time : {formatTime(data.sale.saleDate)}</Box>
                            <Box>User : {cashier ?? '-'}</Box>
                            <Box sx={{ gridColumn: '1 / -1' }}>Customer : CASH CUSTOMER</Box>
                        </Box>

                        {/* ---- Items ---- */}
                        <Box
                            component="table"
                            sx={{
                                width: '100%',
                                borderCollapse: 'collapse',
                                mt: 1.5,
                                fontFamily: SERIF,
                                '& th': {
                                    textAlign: 'right',
                                    fontWeight: 800,
                                    paddingBottom: '3px',
                                    borderBottom: '1px solid #000',
                                },
                                '& th:first-of-type': { textAlign: 'left' },
                                '& td': { padding: '1px 0', textAlign: 'right' },
                            }}
                        >
                            <thead>
                            <tr>
                                <th>Product</th>
                                <th>Qty</th>
                                <th>Unit Price</th>
                                <th>Dis</th>
                                <th>Amount</th>
                            </tr>
                            </thead>
                            <tbody>
                            {lines.map((line, index) => (
                                <Fragment key={index}>
                                    <tr>
                                        <Box component="td" colSpan={5} sx={{ textAlign: 'left !important', pt: '4px !important' }}>
                                            {index + 1}&nbsp;&nbsp;&nbsp;{line.name.toUpperCase()}
                                        </Box>
                                    </tr>
                                    {line.rows.map((row) => (
                                        <tr key={row.saleItemId}>
                                            <td />
                                            <td>{row.quantity}&nbsp;&nbsp;X</td>
                                            <td>{amount(row.unitPrice)}</td>
                                            <td>{amount(row.discount)}</td>
                                            <td>{amount(row.totalPrice)}</td>
                                        </tr>
                                    ))}
                                </Fragment>
                            ))}
                            </tbody>
                        </Box>

                        {/* ---- Totals ---- */}
                        <Box
                            sx={{
                                ml: 'auto',
                                width: '72%',
                                mt: 1.5,
                                fontFamily: SANS,
                                fontSize: '13px',
                                '& .row': { display: 'flex', justifyContent: 'space-between', py: '1px' },
                                '& .big': { fontWeight: 800, fontSize: '15px' },
                            }}
                        >
                            <div className="row big">
                                <span>GROSS TOTAL</span>
                                <span>{amount(data.sale.subtotal)}</span>
                            </div>
                            <div className="row">
                                <span>DISCOUNT</span>
                                <span>{amount(data.sale.discount)}</span>
                            </div>
                            <div className="row">
                                <span>TAX</span>
                                <span>{amount(data.sale.tax)}</span>
                            </div>
                            <Box sx={{ borderTop: '1px solid #000', my: '3px' }} />
                            <div className="row big">
                                <span>NET TOTAL</span>
                                <span>{amount(data.sale.totalAmount)}</span>
                            </div>
                            {isCash ? (
                                <>
                                    <div className="row">
                                        <span>CASH TEND</span>
                                        <span>{amount(tendered)}</span>
                                    </div>
                                    <div className="row">
                                        <span>CASH BALANCE</span>
                                        <span>{amount(balance)}</span>
                                    </div>
                                </>
                            ) : (
                                <div className="row">
                                    <span>CARD PAYMENT</span>
                                    <span>{amount(payment?.amount)}</span>
                                </div>
                            )}
                        </Box>

                        <Typography sx={{ fontFamily: SANS, fontSize: '13px', mt: 1.5 }}>
                            {isCash ? 'CSH' : 'CRD'}
                        </Typography>
                        <Typography sx={{ fontFamily: SANS, fontSize: '13px', mt: 0.5 }}>
                            [ {itemCount} Item(s) ]
                        </Typography>

                        {/* ---- Footer ---- */}
                        <Box sx={{ textAlign: 'center', fontFamily: SANS, mt: 2 }}>
                            <Typography sx={{ fontFamily: SANS, fontWeight: 800, fontSize: '15px' }}>
                                THANK YOU !
                            </Typography>
                            {RECEIPT_POLICY_LINES.map((line) => (
                                <Typography key={line} sx={{ fontFamily: SANS, fontSize: '12px' }}>
                                    {line}
                                </Typography>
                            ))}
                        </Box>
                        {RECEIPT_FOOTER_LINE && (
                            <Box sx={{ borderTop: '1px solid #000', mt: 1.5, pt: 0.75, textAlign: 'center', fontFamily: SANS, fontSize: '12px' }}>
                                {RECEIPT_FOOTER_LINE}
                            </Box>
                        )}
                    </Box>
                )}
            </DialogContent>
            <DialogActions className="no-print">
                <Button onClick={onClose}>Close</Button>
                <Button
                    variant="contained"
                    startIcon={<PrintIcon />}
                    disabled={!data}
                    onClick={() => window.print()}
                >
                    Print
                </Button>
            </DialogActions>
        </Dialog>
    )
}
