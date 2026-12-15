import { apiSlice } from "../apiSlice";

const buyNowApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    buyNow: builder.mutation({
      query: (body) => ({
        url: "/buy-now",
        method: "POST",
        body,
      }),
      invalidatesTags: ["buyNow", "cart"],
    }),
  }),
});

export const { useBuyNowMutation } = buyNowApi;
