import { apiSlice } from "../apiSlice";

const cartUpdateApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    cartUpdate: builder.mutation({
      query: (body) => ({
        url: "/cart-update",
        method: "POST",
        body,
      }),
      invalidatesTags: ["cart"],
    }),
    getCart: builder.query({
      query: () => ({
        url: "/cart",
        method: "GET",
      }),
      providesTags: ["cart"],
    }),
  }),
});

export const { useCartUpdateMutation, useGetCartQuery } = cartUpdateApi;
