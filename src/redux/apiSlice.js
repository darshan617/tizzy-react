import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import Cookies from "js-cookie";

const CART_SESSION_KEY = "cartSessionId";
export const getCartSessionId = () => Cookies.get(CART_SESSION_KEY);
export const setCartSessionId = (sessionId) => {
  if (sessionId && !Cookies.get("token")) {
    Cookies.set(CART_SESSION_KEY, sessionId, { expires: 7, path: "/" });
  }
};

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: "https://stagingsuperadmin.tizzygroup.com/api/v1/b2c/",
    prepareHeaders: (headers) => {
      const token = Cookies.get("token");
      const tokenType = Cookies.get("token_type") || "Bearer";

      if (token) {
        headers.set("Authorization", `${tokenType} ${token}`);
      } else {
        const sessionId = getCartSessionId();
        if (sessionId) headers.set("session_id", sessionId);
      }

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
