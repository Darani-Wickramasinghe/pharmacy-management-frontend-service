const key = (saleId) => `receipt-extra-${saleId}`

export function saveReceiptExtra(saleId, extra) {
    try {
        localStorage.setItem(key(saleId), JSON.stringify(extra))
    } catch {
        // storage full or blocked: the invoice still prints without it
    }
}

export function loadReceiptExtra(saleId) {
    try {
        const raw = localStorage.getItem(key(saleId))
        return raw ? JSON.parse(raw) : null
    } catch {
        return null
    }
}
