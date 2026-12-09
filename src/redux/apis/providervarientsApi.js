import { apiSlice } from "../apiSlice";

const providerVarientsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    providerVarients: builder.mutation({
      query: ({ body }) => ({
        url: "https://stagingsuperadmin.tizzygroup.com/api/v1/partner/providers-variants",
        method: "POST",
        body,
      }),
      invalidatesTags: ["varients"],
    }),
  }),
});

export const { useProviderVarientsMutation } = providerVarientsApi;
