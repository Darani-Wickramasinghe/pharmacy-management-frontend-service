import {
  createApi,
  fetchBaseQuery,

} from '@reduxjs/toolkit/query/react'
import { CORE_API, NOTIFICATION_API } from '../config'
import { loggedOut } from '../features/auth/authSlice'

const rawBaseQuery = fetchBaseQuery({
  baseUrl: '',
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.token
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return headers
  },
})

// Logs the user out when the token is rejected (expired or invalid).
const baseQuery

 = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions)

  const url = typeof args === 'string' ? args : args.url
  const isAuthCall = url.includes('/api/auth/')

  if (result.error?.status === 401 && !isAuthCall) {
    api.dispatch(loggedOut())
  }

  return result
}

const core = (path) => `${CORE_API}${path}`
const notif = (path) => `${NOTIFICATION_API}${path}`

export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: [
    'Medicine',
    'Category',
    'Batch',
    'Stock',
    'Sale',
    'SaleItem',
    'Grn',
    'GrnItem',
    'Supplier',
    'Notification',
    'SupplierOrder',
    'User',
    'Role',
    'PurchaseOrder',
    'PurchaseOrderItem',
    'StockTx',
    'Audit',
  ],
  endpoints: (build) => ({
    // ---------------- Auth ----------------
    login: build.mutation

({
      query: (body) => ({
        url: core('/api/auth/login'),
        method: 'POST',
        body,
      }),
    }),
    forgotPassword: build.mutation({
      query: (body) => ({
        url: core('/api/auth/forgot-password'),
        method: 'POST',
        body,
      }),
    }),
    resetPassword: build.mutation

({
      query: (body) => ({
        url: core('/api/auth/reset-password'),
        method: 'POST',
        body,
      }),
    }),

    // ---------------- Medicines ----------------
    getMedicines: build.query({
      query: () => core('/api/medicines'),
      providesTags: ['Medicine'],
    }),
    createMedicine: build.mutation({
      query: (body) => ({
        url: core('/api/medicines'),
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Medicine', 'Stock'],
    }),
    updateMedicine: build.mutation

({
      query: ({ id, body }) => ({
        url: core(`/api/medicines/${id}`),
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Medicine', 'Stock'],
    }),
    deleteMedicine: build.mutation({
      query: (id) => ({
        url: core(`/api/medicines/${id}`),
        method: 'DELETE',
      }),
      invalidatesTags: ['Medicine', 'Stock'],
    }),
    getCategories: build.query({
      query: () => core('/api/medicine-categories'),
      providesTags: ['Category'],
    }),
    createCategory: build.mutation

({
      query: (body) => ({
        url: core('/api/medicine-categories'),
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Category'],
    }),
    posSearch: build.query({
      query: (name) =>
        core(`/api/medicines/pos-search?name=${encodeURIComponent(name)}`),
      providesTags: ['Stock'],
    }),
    getStockView: build.query({
      query: () => core('/api/medicines/stock-view'),
      providesTags: ['Stock'],
    }),
    getLowStock: build.query({
      query: () => core('/api/medicines/low-stock'),
      providesTags: ['Stock'],
    }),

    // ---------------- Batches ----------------
    getBatches: build.query({
      query: () => core('/api/medicine-batches'),
      providesTags: ['Batch'],
    }),
    getBatchesByMedicine: build.query({
      query: (medicineId) =>
        core(`/api/medicine-batches/medicine/${medicineId}`),
      providesTags: ['Batch'],
    }),
    getNearExpiry: build.query({
      query: (days) => core(`/api/medicine-batches/near-expiry?days=${days}`),
      providesTags: ['Batch'],
    }),
    getExpired: build.query({
      query: () => core('/api/medicine-batches/expired'),
      providesTags: ['Batch'],
    }),
    createBatch: build.mutation

({
      query: ({ medicineId, body }) => ({
        url: core(`/api/medicine-batches/medicine/${medicineId}`),
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Batch'],
    }),
    adjustStock: build.mutation

({
      query: ({ batchId, body }) => ({
        url: core(`/api/stock-transactions/batch/${batchId}/adjust`),
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Batch', 'Stock'],
    }),

    // ---------------- Suppliers ----------------
    getSuppliers: build.query({
      query: () => core('/api/suppliers'),
      providesTags: ['Supplier'],
    }),

    // ---------------- GRN ----------------
    getGrns: build.query({
      query: () => core('/api/grns'),
      providesTags: ['Grn'],
    }),
    createGrn: build.mutation

({
      query: ({ supplierId, purchaseOrderId, body }) => ({
        url: core(
          `/api/grns/supplier/${supplierId}${
            purchaseOrderId ? `?purchaseOrderId=${purchaseOrderId}` : ''
          }`,
        ),
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Grn'],
    }),
    getGrnItems: build.query({
      query: (grnId) => core(`/api/grn-items/grn/${grnId}`),
      providesTags: ['GrnItem'],
    }),
    createGrnItem: build.mutation

({
      query: ({ grnId, medicineId, batchId, body }) => ({
        url: core(
          `/api/grn-items/grn/${grnId}/medicine/${medicineId}/batch/${batchId}`,
        ),
        method: 'POST',
        body,
      }),
      invalidatesTags: ['GrnItem', 'Grn', 'Batch', 'Stock'],
    }),
    deleteGrnItem: build.mutation({
      query: (id) => ({
        url: core(`/api/grn-items/${id}`),
        method: 'DELETE',
      }),
      invalidatesTags: ['GrnItem', 'Grn', 'Batch', 'Stock'],
    }),

    // ---------------- Sales / POS ----------------
    createSale: build.mutation

({
      query: (body) => ({
        url: core('/api/sales'),
        method: 'POST',
        body,
      }),
    }),
    getSale: build.query({
      query: (id) => core(`/api/sales/${id}`),
      providesTags: (_r, _e, id) => [{ type: 'Sale', id }],
    }),
    getMySales: build.query({
      query: () => core('/api/sales/mine'),
      providesTags: [{ type: 'Sale', id: 'LIST' }],
    }),
    getAllSales: build.query({
      query: () => core('/api/sales'),
      providesTags: [{ type: 'Sale', id: 'LIST' }],
    }),
    deleteSale: build.mutation({
      query: (id) => ({
        url: core(`/api/sales/${id}`),
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Sale', id: 'LIST' }, 'Stock', 'Batch'],
    }),
    getSaleItems: build.query({
      query: (saleId) => core(`/api/sale-items/sale/${saleId}`),
      providesTags: ['SaleItem'],
    }),
    addSaleItem: build.mutation

({
      query: ({ saleId, medicineId, batchId, ...rest }) => ({
        url: core(
          `/api/sale-items/sale/${saleId}/medicine/${medicineId}/batch/${batchId}`,
        ),
        method: 'POST',
        // The server uses the batch price and cost; unitCost is only
        // here because the request is validated.
        body: { ...rest, unitCost: 0 },
      }),
      invalidatesTags: (_r, _e, arg) => [
        'SaleItem',
        'Stock',
        'Batch',
        { type: 'Sale', id: arg.saleId },
      ],
    }),
    removeSaleItem: build.mutation

({
      query: ({ saleItemId }) => ({
        url: core(`/api/sale-items/${saleItemId}`),
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, arg) => [
        'SaleItem',
        'Stock',
        'Batch',
        { type: 'Sale', id: arg.saleId },
      ],
    }),
    pay: build.mutation

({
      query: ({ saleId, paymentMethod, amount }) => ({
        url: core(`/api/payments/sale/${saleId}`),
        method: 'POST',
        body: {
          sale: { saleId },
          paymentMethod,
          amount,
          paymentStatus: 'COMPLETED',
        },
      }),
      invalidatesTags: (_r, _e, arg) => [
        { type: 'Sale', id: 'LIST' },
        { type: 'Sale', id: arg.saleId },
      ],
    }),
    getReceipt: build.query({
      query: (saleId) => core(`/api/sales/${saleId}/receipt`),
      providesTags: (_r, _e, id) => [{ type: 'Sale', id }],
    }),
    createReturn: build.mutation

({
      query: ({ saleItemId, ...body }) => ({
        url: core(`/api/sales/items/${saleItemId}/returns`),
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Stock', 'Batch'],
    }),
    getMyDailyIncome: build.query({
      query: (date) =>
        core(
          `/api/sales/mine/daily-income${date ? `?date=${date}` : ''}`,
        ),
      providesTags: [{ type: 'Sale', id: 'LIST' }],
    }),

    // ---------------- Notifications ----------------
    getNotifications: build.query

({
      query: ({ page, size, unreadOnly }) =>
        notif(
          `/api/notifications?page=${page}&size=${size}&unreadOnly=${unreadOnly}`,
        ),
      providesTags: ['Notification'],
    }),
    getUnreadCount: build.query({
      query: () => notif('/api/notifications/unread-count'),
      providesTags: ['Notification'],
    }),
    getUnreadNotifications: build.query({
      query: () => notif('/api/notifications/unread'),
      providesTags: ['Notification'],
    }),
    markNotificationRead: build.mutation({
      query: (id) => ({
        url: notif(`/api/notifications/${id}/read`),
        method: 'PATCH',
      }),
      invalidatesTags: ['Notification'],
    }),
    markAllNotificationsRead: build.mutation({
      query: () => ({
        url: notif('/api/notifications/read-all'),
        method: 'PATCH',
      }),
      invalidatesTags: ['Notification'],
    }),
    deleteNotification: build.mutation({
      query: (id) => ({
        url: notif(`/api/notifications/${id}`),
        method: 'DELETE',
      }),
      invalidatesTags: ['Notification'],
    }),

    // ---------------- Supplier portal ----------------
    getSupplierOrders: build.query({
      query: () => core('/api/supplier-portal/orders'),
      providesTags: ['SupplierOrder'],
    }),
    acceptSupplierOrder: build.mutation({
      query: (id) => ({
        url: core(`/api/supplier-portal/orders/${id}/accept`),
        method: 'POST',
      }),
      invalidatesTags: ['SupplierOrder'],
    }),
    rejectSupplierOrder: build.mutation

({
      query: ({ id, reason }) => ({
        url: core(`/api/supplier-portal/orders/${id}/reject`),
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['SupplierOrder'],
    }),
    provideSupplierInvoice: build.mutation

({
      query: ({ id, ...body }) => ({
        url: core(`/api/supplier-portal/orders/${id}/invoice`),
        method: 'POST',
        body,
      }),
      invalidatesTags: ['SupplierOrder'],
    }),
  }),
})

export const {
  useLoginMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useGetMedicinesQuery,
  useCreateMedicineMutation,
  useUpdateMedicineMutation,
  useDeleteMedicineMutation,
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  usePosSearchQuery,
  useGetStockViewQuery,
  useGetLowStockQuery,
  useGetBatchesQuery,
  useGetBatchesByMedicineQuery,
  useGetNearExpiryQuery,
  useGetExpiredQuery,
  useCreateBatchMutation,
  useAdjustStockMutation,
  useGetSuppliersQuery,
  useGetGrnsQuery,
  useCreateGrnMutation,
  useGetGrnItemsQuery,
  useCreateGrnItemMutation,
  useDeleteGrnItemMutation,
  useCreateSaleMutation,
  useGetSaleQuery,
  useGetMySalesQuery,
  useGetAllSalesQuery,
  useDeleteSaleMutation,
  useGetSaleItemsQuery,
  useAddSaleItemMutation,
  useRemoveSaleItemMutation,
  usePayMutation,
  useGetReceiptQuery,
  useCreateReturnMutation,
  useGetMyDailyIncomeQuery,
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useGetUnreadNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useDeleteNotificationMutation,
  useGetSupplierOrdersQuery,
  useAcceptSupplierOrderMutation,
  useRejectSupplierOrderMutation,
  useProvideSupplierInvoiceMutation,
} = api
