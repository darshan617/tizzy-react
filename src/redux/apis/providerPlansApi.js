import { apiSlice } from "../apiSlice";

const providerPlansApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    providerPlan: builder.mutation({
      query: ({ body }) => ({
        url: "https://stagingsuperadmin.tizzygroup.com/api/v1/b2c/providers-plans",
        method: "POST",
        body,
      }),
      invalidatesTags: ["plans"],
    }),
  }),
});

export const { useProviderPlanMutation } = providerPlansApi;
