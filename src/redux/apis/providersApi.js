import { apiSlice } from "../apiSlice";

const providersApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    providers: builder.mutation({
      query: () => ({
        url: "https://stagingsuperadmin.tizzygroup.com/api/v1/b2c/providers",
        method: "GET",
      }),
      invalidatesTags: ["providers"],
    }),
  }),
});

export const { useProvidersMutation } = providersApi;
