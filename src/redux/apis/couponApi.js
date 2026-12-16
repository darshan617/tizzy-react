import { apiSlice } from "../apiSlice";

const couponApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    applyCoupon: builder.mutation({
      query: (body) => ({
        url: "/apply-coupon",
        method: "POST",
        body,
      }),
      invalidatesTags: ["coupon", "checkout"],
    }),
    removeCoupon: builder.mutation({
      query: (body) => ({
        url: "/remove-coupon",
        method: "POST",
        body,
      }),
      invalidatesTags: ["coupon", "checkout"],
    }),
  }),
});

export const { useApplyCouponMutation, useRemoveCouponMutation } = couponApi;
