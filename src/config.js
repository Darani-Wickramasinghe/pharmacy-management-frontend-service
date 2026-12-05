export const CORE_API =
    import.meta.env.VITE_CORE_API_URL ?? 'http://localhost:8081'

export const NOTIFICATION_API =
    import.meta.env.VITE_NOTIFICATION_API_URL ?? 'http://localhost:8082'

export const APP_NAME = import.meta.env.VITE_APP_NAME ?? 'Shehan Pharmacy'

export const PHARMACY_ADDRESS = import.meta.env.VITE_PHARMACY_ADDRESS ?? ''
export const PHARMACY_PHONE = import.meta.env.VITE_PHARMACY_PHONE ?? ''

export const RECEIPT_POLICY_LINES = (
    import.meta.env.VITE_RECEIPT_POLICY ??
    'EXCHANGE POSSIBLE WITHIN 7 DAYS|(NO CASH REFUND)'
)
    .split('|')
    .map((line) => line.trim())
    .filter(Boolean)

export const RECEIPT_FOOTER_LINE = import.meta.env.VITE_RECEIPT_FOOTER ?? ''

export const RECEIPT_WIDTH_MM = Number(
    import.meta.env.VITE_RECEIPT_WIDTH_MM ?? 148,
)
