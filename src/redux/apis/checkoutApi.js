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
  }),
});

export const {
  useCheckoutMutation,
  useGetCheckoutDetailsQuery,
  useUpdateCheckoutDetailsMutation,
} = checkoutApi;