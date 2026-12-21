import { apiSlice } from "../apiSlice";

const checkoutApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    checkout: builder.mutation({
      query: (body) => ({
        url: "/checkout/initiate",
        method: "POST",
        body,
      }),
      invalidatesTags: ["checkout"],
    }),
    verifyCheckoutPayment: builder.mutation({
      query: (body) => ({
        url: "/checkout/verify-payment",
        method: "POST",
        body,
      }),
      invalidatesTags: ["checkout"],
    }),

    getCheckoutDetails: builder.query({
      query: () => ({
        url: "/checkout",
        method: "GET",
      }),
      providesTags: ["checkout"],
    }),
    updateCheckoutDetails: builder.mutation({
      query: (body) => ({
        url: "/checkout/update",
        method: "POST",
        body,
      }),
      invalidatesTags: ["checkout"],
    }),
    checkDomainRequest: builder.mutation({
      query: (body) => ({
        url: "/check-domain",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useCheckoutMutation,
  useCheckDomainRequestMutation,
  useGetCheckoutDetailsQuery,
  useUpdateCheckoutDetailsMutation,
  useVerifyCheckoutPaymentMutation,
} = checkoutApi;
