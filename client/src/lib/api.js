import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.DEV
      ? import.meta.env.VITE_API_URL || "/api/v1"
      : "/api/v1",
    credentials: "include",
    prepareHeaders: (headers, { getState }) => {
      const businessId = getState().app?.businessId;
      if (businessId) {
        headers.set("x-business-id", businessId);
      }
      return headers;
    }
  }),
  tagTypes: [
    "Auth",
    "Business",
    "Party",
    "Account",
    "Purchase",
    "Sale",
    "Inventory",
    "Payment",
    "Expense",
    "TractorWork",
    "BusinessMember",
    "Report"
  ],
  endpoints: (builder) => ({
    getCurrentUser: builder.query({
      query: () => "/auth/me",
      providesTags: ["Auth"]
    }),
    login: builder.mutation({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body
      }),
      invalidatesTags: ["Auth"]
    }),
    register: builder.mutation({
      query: (body) => ({
        url: "/auth/register",
        method: "POST",
        body
      }),
      invalidatesTags: ["Auth"]
    }),
    logout: builder.mutation({
      query: () => ({
        url: "/auth/logout",
        method: "POST"
      }),
      invalidatesTags: ["Auth"]
    }),
    getBusinesses: builder.query({
      query: () => "/businesses",
      providesTags: ["Business"]
    }),
    createBusiness: builder.mutation({
      query: (body) => ({
        url: "/businesses",
        method: "POST",
        body
      }),
      invalidatesTags: ["Business"]
    }),
    getBusinessMembers: builder.query({
      query: (businessId) => `/businesses/${businessId}/members`,
      providesTags: ["BusinessMember"]
    }),
    addBusinessMember: builder.mutation({
      query: ({ businessId, ...body }) => ({
        url: `/businesses/${businessId}/members`,
        method: "POST",
        body
      }),
      invalidatesTags: ["Business", "BusinessMember"]
    }),
    updateBusinessMember: builder.mutation({
      query: ({ businessId, memberId, ...body }) => ({
        url: `/businesses/${businessId}/members/${memberId}`,
        method: "PATCH",
        body
      }),
      invalidatesTags: ["Business", "BusinessMember"]
    }),
    removeBusinessMember: builder.mutation({
      query: ({ businessId, memberId }) => ({
        url: `/businesses/${businessId}/members/${memberId}`,
        method: "DELETE"
      }),
      invalidatesTags: ["Business", "BusinessMember"]
    }),
    getParties: builder.query({
      query: (_businessId) => "/parties",
      providesTags: ["Party"]
    }),
    createParty: builder.mutation({
      query: (body) => ({
        url: "/parties",
        method: "POST",
        body
      }),
      invalidatesTags: ["Party"]
    }),
    getAccounts: builder.query({
      query: (_businessId) => "/accounts",
      providesTags: ["Account"]
    }),
    getGeneralLedger: builder.query({
      query: ({ accountId }) => `/reports/general-ledger/${accountId}`,
      providesTags: ["Report"]
    }),
    seedAccounts: builder.mutation({
      query: () => ({
        url: "/accounts/seed",
        method: "POST"
      }),
      invalidatesTags: ["Account"]
    }),
    getPurchases: builder.query({
      query: (_businessId) => "/purchases",
      providesTags: ["Purchase"]
    }),
    createPurchase: builder.mutation({
      query: (body) => ({
        url: "/purchases",
        method: "POST",
        body
      }),
      invalidatesTags: ["Purchase", "Inventory", "Report", "Party"]
    }),
    updatePurchaseInvoiceNumber: builder.mutation({
      query: ({ purchaseId, invoiceNumber }) => ({
        url: `/purchases/${purchaseId}/invoice-number`,
        method: "PATCH",
        body: { invoiceNumber }
      }),
      invalidatesTags: ["Purchase", "Inventory"]
    }),
    getSales: builder.query({
      query: (_businessId) => "/sales",
      providesTags: ["Sale"]
    }),
    createSale: builder.mutation({
      query: (body) => ({
        url: "/sales",
        method: "POST",
        body
      }),
      invalidatesTags: ["Sale", "Inventory", "Report", "Party"]
    }),
    createCapital: builder.mutation({
      query: (body) => ({
        url: "/capital",
        method: "POST",
        body
      }),
      invalidatesTags: ["Account", "Report"]
    }),
    getPayments: builder.query({
      query: (_businessId) => "/payments",
      providesTags: ["Payment"]
    }),
    createPayment: builder.mutation({
      query: (body) => ({
        url: "/payments",
        method: "POST",
        body
      }),
      invalidatesTags: [
        "Payment",
        "Purchase",
        "Sale",
        "Party",
        "Account",
        "Report"
      ]
    }),
    getExpenses: builder.query({
      query: (_businessId) => "/expenses",
      providesTags: ["Expense"]
    }),
    createExpense: builder.mutation({
      query: (body) => ({
        url: "/expenses",
        method: "POST",
        body
      }),
      invalidatesTags: ["Expense", "Account", "Report"]
    }),
    getTractorWork: builder.query({
      query: () => "/tractor-work",
      providesTags: ["TractorWork"]
    }),
    createTractorWork: builder.mutation({
      query: (body) => ({
        url: "/tractor-work",
        method: "POST",
        body
      }),
      invalidatesTags: ["TractorWork"]
    }),
    getInventoryReport: builder.query({
      query: (_businessId) => "/inventory/report",
      providesTags: ["Inventory"]
    }),
    getInventoryLots: builder.query({
      query: (options) =>
        options?.includeSoldOut
          ? "/inventory/lots?includeSoldOut=true"
          : "/inventory/lots",
      providesTags: ["Inventory"]
    }),
    getDashboard: builder.query({
      query: (options) => {
        const params = new URLSearchParams();
        if (options?.from) params.set("from", options.from);
        if (options?.to) params.set("to", options.to);
        const query = params.toString();
        return `/reports/dashboard${query ? `?${query}` : ""}`;
      },
      providesTags: ["Report"]
    })
  })
});

export const {
  useGetCurrentUserQuery,
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useGetBusinessesQuery,
  useCreateBusinessMutation,
  useGetBusinessMembersQuery,
  useAddBusinessMemberMutation,
  useUpdateBusinessMemberMutation,
  useRemoveBusinessMemberMutation,
  useGetPartiesQuery,
  useCreatePartyMutation,
  useGetAccountsQuery,
  useGetGeneralLedgerQuery,
  useSeedAccountsMutation,
  useGetPurchasesQuery,
  useCreatePurchaseMutation,
  useUpdatePurchaseInvoiceNumberMutation,
  useGetSalesQuery,
  useCreateSaleMutation,
  useCreateCapitalMutation,
  useGetPaymentsQuery,
  useCreatePaymentMutation,
  useGetExpensesQuery,
  useCreateExpenseMutation,
  useGetTractorWorkQuery,
  useCreateTractorWorkMutation,
  useGetInventoryReportQuery,
  useGetInventoryLotsQuery,
  useGetDashboardQuery
} = api;
