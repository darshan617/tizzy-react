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
  }),
});

export const { useCheckoutMutation } = checkoutApi;
