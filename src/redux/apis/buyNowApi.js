import { apiSlice, setCartSessionId } from "../apiSlice";

const buyNowApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    buyNow: builder.mutation({
      query: (body) => ({
        url: "/buy-now",
        method: "POST",
        body,
      }),
      transformResponse: (response) => {
        setCartSessionId(response?.data?.session_id);
        return response;
      },
      invalidatesTags: ["buyNow", "cart"],
    }),
  }),
});

export const { useBuyNowMutation } = buyNowApi;
