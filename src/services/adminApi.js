import { CORE_API } from '../config'
import { api } from './api'

const core = (path) => `${CORE_API}${path}`

export const adminApi = api.injectEndpoints({
  endpoints: (build) => ({
    // ---------------- Suppliers ----------------
    createSupplier: build.mutation({
      query: (body) => ({ url: core('/api/suppliers'), method: 'POST', body }),
      invalidatesTags: ['Supplier'],
    }),
    updateSupplier: build.mutation

({
      query: ({ id, body }) => ({
        url: core(`/api/suppliers/${id}`),
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Supplier'],
    }),
    deleteSupplier: build.mutation({
      query: (id) => ({ url: core(`/api/suppliers/${id}`), method: 'DELETE' }),
      invalidatesTags: ['Supplier'],
    }),
    linkSupplierUser: build.mutation

({
      query: ({ supplierId, userId }) => ({
        url: core(`/api/suppliers/${supplierId}/user/${userId}`),
        method: 'PUT',
      }),
      invalidatesTags: ['Supplier'],
    }),
    unlinkSupplierUser: build.mutation({
      query: (supplierId) => ({
        url: core(`/api/suppliers/${supplierId}/user`),
        method: 'DELETE',
      }),
      invalidatesTags: ['Supplier'],
    }),

    // ---------------- Users ----------------
    getUsers: build.query({
      query: () => core('/api/users'),
      providesTags: ['User'],
    }),
    getRoles: build.query({
      query: () => core('/api/roles'),
      providesTags: ['Role'],
    }),
    createUser: build.mutation({
      query: (body) => ({ url: core('/api/users'), method: 'POST', body }),
      invalidatesTags: ['User'],
    }),
    updateUser: build.mutation({
      query: ({ id, body }) => ({
        url: core(`/api/users/${id}`),
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['User'],
    }),
    // The backend deactivates the user instead of deleting.
    deactivateUser: build.mutation({
      query: (id) => ({ url: core(`/api/users/${id}`), method: 'DELETE' }),
      invalidatesTags: ['User'],
    }),

    // ---------------- Purchase orders ----------------
    getPurchaseOrders: build.query({
      query: () => core('/api/purchase-orders'),
      providesTags: ['PurchaseOrder'],
    }),
    createPurchaseOrder: build.mutation

({
      query: ({ supplierId, body }) => ({
        url: core(`/api/purchase-orders/supplier/${supplierId}`),
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PurchaseOrder'],
    }),
    sendPurchaseOrder: build.mutation({
      query: (id) => ({
        url: core(`/api/purchase-orders/${id}/send`),
        method: 'POST',
      }),
      invalidatesTags: ['PurchaseOrder'],
    }),
    cancelPurchaseOrder: build.mutation({
      query: (id) => ({
        url: core(`/api/purchase-orders/${id}/cancel`),
        method: 'POST',
      }),
      invalidatesTags: ['PurchaseOrder'],
    }),
    deletePurchaseOrder: build.mutation({
      query: (id) => ({
        url: core(`/api/purchase-orders/${id}`),
        method: 'DELETE',
      }),
      invalidatesTags: ['PurchaseOrder'],
    }),
    getPurchaseOrderItems: build.query({
      query: (poId) => core(`/api/purchase-order-items/order/${poId}`),
      providesTags: ['PurchaseOrderItem'],
    }),
    addPurchaseOrderItem: build.mutation

({
      query: ({ poId, medicineId, body }) => ({
        url: core(
          `/api/purchase-order-items/order/${poId}/medicine/${medicineId}`,
        ),
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PurchaseOrderItem', 'PurchaseOrder'],
    }),
    deletePurchaseOrderItem: build.mutation({
      query: (id) => ({
        url: core(`/api/purchase-order-items/${id}`),
        method: 'DELETE',
      }),
      invalidatesTags: ['PurchaseOrderItem', 'PurchaseOrder'],
    }),

    // ---------------- History ----------------
    getStockTransactions: build.query({
      query: () => core('/api/stock-transactions'),
      providesTags: ['StockTx', 'Stock'],
    }),
    getAuditLogs: build.query({
      query: () => core('/api/audit-logs'),
      providesTags: ['Audit'],
    }),

    // ---------------- Reports ----------------
    getSalesSummary: build.query

({
      query: ({ startDate, endDate, groupBy }) =>
        core(
          `/api/reports/sales-summary?startDate=${startDate}&endDate=${endDate}&groupBy=${groupBy}`,
        ),
    }),
    getProfitIncome: build.query

({
      query: ({ startDate, endDate }) =>
        core(
          `/api/reports/profit-income?startDate=${startDate}&endDate=${endDate}`,
        ),
    }),
    getStockReport: build.query({
      query: () => core('/api/reports/stock'),
    }),
    getPurchaseReport: build.query

({
      query: ({ startDate, endDate }) =>
        core(
          `/api/reports/purchases?startDate=${startDate}&endDate=${endDate}`,
        ),
    }),
    getExpiryReport: build.query({
      query: (days) => core(`/api/reports/expiry?days=${days}`),
    }),
  }),
})

export const {
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
  useLinkSupplierUserMutation,
  useUnlinkSupplierUserMutation,
  useGetUsersQuery,
  useGetRolesQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeactivateUserMutation,
  useGetPurchaseOrdersQuery,
  useCreatePurchaseOrderMutation,
  useSendPurchaseOrderMutation,
  useCancelPurchaseOrderMutation,
  useDeletePurchaseOrderMutation,
  useGetPurchaseOrderItemsQuery,
  useAddPurchaseOrderItemMutation,
  useDeletePurchaseOrderItemMutation,
  useGetStockTransactionsQuery,
  useGetAuditLogsQuery,
  useLazyGetSalesSummaryQuery,
  useGetSalesSummaryQuery,
  useLazyGetProfitIncomeQuery,
  useLazyGetStockReportQuery,
  useLazyGetPurchaseReportQuery,
  useLazyGetExpiryReportQuery,
} = adminApi
