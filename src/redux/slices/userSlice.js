import { createSlice } from "@reduxjs/toolkit";

const BUY_NOW_KEY = "tizzy_buy_now";

const readBuyNow = () => {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(BUY_NOW_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeBuyNow = (plan) => {
  if (typeof window === "undefined") return;
  try {
    if (plan) sessionStorage.setItem(BUY_NOW_KEY, JSON.stringify(plan));
    else sessionStorage.removeItem(BUY_NOW_KEY);
  } catch {
    /* ignore */
  }
};

const initialState = {
  userData: {},
  buyNowPlan: null,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUserData: (state, { payload }) => {
      state.userData = payload;
    },
    setBuyNowPlan: (state, { payload }) => {
      state.buyNowPlan = payload;
      writeBuyNow(payload);
    },
    clearBuyNowPlan: (state) => {
      state.buyNowPlan = null;
      writeBuyNow(null);
    },
    hydrateBuyNowPlan: (state) => {
      if (!state.buyNowPlan) {
        state.buyNowPlan = readBuyNow();
      }
    },
  },
});

export const {
  setUserData,
  setBuyNowPlan,
  clearBuyNowPlan,
  hydrateBuyNowPlan,
} = userSlice.actions;

export const selectUserData = (state) => state.user.userData;
export const selectBuyNowPlan = (state) => state.user.buyNowPlan;

export default userSlice.reducer;
