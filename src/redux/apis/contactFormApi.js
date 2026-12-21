import { apiSlice } from "../apiSlice";

const contactFormApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    contactForm: builder.mutation({
      query: (body) => ({
        url: "/connect",
        method: "POST",
        body,
      }),
      invalidatesTags: ["contactForm"],
    }),
  }),
});

export const { useContactFormMutation } = contactFormApi;
