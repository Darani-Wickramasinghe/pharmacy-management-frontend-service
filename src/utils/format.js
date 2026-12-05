export function money(value) {
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    minimumFractionDigits: 2,
  }).format(value ?? 0)
}

export function dateTime(value) {
  if (!value) return '-'
  return new Date(value).toLocaleString()
}

export function dateOnly(value) {
  if (!value) return '-'
  return new Date(value).toLocaleDateString()
}

// Today's date in the user's own time zone (not UTC).
export function today() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Local date-time without a time zone, as the backend expects.
export function nowLocalIso() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  )
}

export function invoiceNumber() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const stamp =
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  return `INV-${stamp}-${Math.floor(Math.random() * 900 + 100)}`
}

// Reads the message the backend sends: {status, message, timestamp}
export function errorMessage(error) {
  if (typeof error === 'object' && error !== null) {
    const e = error

    if (e.data?.message) return e.data.message
    if (e.status === 'FETCH_ERROR') {
      return 'Cannot reach the server. Is the backend running?'
    }
    if (e.error) return e.error
  }
  return 'Something went wrong'
}
