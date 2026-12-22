import { apiSlice } from "../apiSlice";

const profileApi = apiSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    profileEdit: builder.mutation({
      query: (body) => ({
        url: "/profile-edit",
        method: "POST",
        body,
      }),
      invalidatesTags: ["profile"],
    }),
  }),
});

export const { useProfileEditMutation } = profileApi;
