# Shehan Pharmacy - Web frontend (complete)

React 19 + Vite + JavaScript + Redux Toolkit (RTK Query) + MUI + Tailwind v4.
Production-built with Vite.

## Run
```powershell
npm install
copy .env.example .env      # set the URLs if your ports differ
npm run dev                 # http://localhost:3000
```
Backend: core service on 8081, notification service on 8082.
`VITE_APP_NAME` changes the name shown in the app and on reports.
For deployment add the site URL to `CORS_ALLOWED_ORIGINS` on both services.

## Screens by role
| Role | Screens |
|---|---|
| Everyone | Login, Forgot password, Reset password (`/reset-password?token=`), Notifications (page + bell) |
| ADMIN | Everything below, plus Point of Sale, Reports, Users, Audit log |
| ADMIN + PHARMACIST | Dashboard (alerts, medicine lookup), Medicines, Stock & Batches (levels, expiring, expired, new batch, write-off/adjust), Goods Received (GRN), Stock History, Purchase Orders, Suppliers, Sales (receipts, returns) |
| CASHIER (+ ADMIN) | Point of Sale (search, discount per line, bill, cash change, payment, printable receipt), Sales, today's income |
| SUPPLIER | My Orders: accept, reject with reason, send invoice |

## Main flows
- **Receive stock:** Goods Received -> pick supplier (and an accepted order if any) ->
  add lines (medicine, batch number, expiry, qty, cost, selling price) -> Save GRN.
  New batches are created automatically; stock and the ledger update.
- **Order from a supplier:** Purchase Orders -> New order -> add medicines -> Send.
  The supplier is notified, answers in their portal, then you receive against the order in a GRN.
- **Supplier login:** Users -> add a user with role SUPPLIER -> Suppliers -> link icon.
- **Reports:** choose type and dates -> Generate -> Print, CSV or Download PDF.

## Notes
- Pharmacists cannot use POS: the backend only lets ADMIN and CASHIER take payments.
- A 401 from the server signs the user out; the token is kept in localStorage.
- An open (unpaid) POS bill survives a page refresh.
- A GRN is saved with several requests. If one fails, the page keeps the
  remaining lines and a retry continues the same GRN.
