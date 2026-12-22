import { apiSlice } from "../apiSlice";

const myOrdersApi = apiSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getMyOrders: builder.query({
      query: ({ page = 1, perPage = 10 } = {}) => ({
        url: "/my-orders",
        method: "GET",
        params: { page, per_page: perPage },
      }),
      providesTags: ["orders"],
    }),
  }),
});

export const { useGetMyOrdersQuery } = myOrdersApi;
