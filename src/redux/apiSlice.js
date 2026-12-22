import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import Cookies from "js-cookie";

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: "https://stagingsuperadmin.tizzygroup.com/api/v1/b2c/",
    prepareHeaders: (headers) => {
      const token = Cookies.get("token");
      if (!token) return headers;

      const tokenType = Cookies.get("token_type") || "Bearer";
      headers.set("Authorization", `${tokenType} ${token}`);
      return headers;
    },
  }),
  tagTypes: [
    "login",
    "signup",
    "plans",
    "buyNow",
    "cart",
    "cartUpdate",
    "checkout",
    "coupon",
    "contactForm",
    "profile",
    "orders",
  ],
  endpoints: (builder) => ({}),
});
