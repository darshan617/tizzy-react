import { apiSlice } from "../apiSlice";

const cartUpdateApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    cartUpdate: builder.mutation({
      query: (body) => ({
        url: "/cart-update",
        method: "POST",
        body,
      }),
      invalidatesTags: ["cartUpdate"],
    }),
  }),
});

export const { useCartUpdateMutation } = cartUpdateApi;
