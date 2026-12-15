"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import { BsShieldFillCheck } from "react-icons/bs";
import { IoMdArrowBack } from "react-icons/io";
import {
  hydrateBuyNowPlan,
  selectBuyNowPlan,
  setBuyNowPlan,
} from "@/redux/slices/userSlice";
import { useCartUpdateMutation } from "@/redux/apis/cartUpdateApi";
import { useToast } from "@/custom-hooks/toast/ToastProvider";

const asList = (value) => (Array.isArray(value) ? value : []);

const formatMoney = (value) => {
  if (value === null || value === undefined || value === "") return "₹0.00";
  if (typeof value === "string" && value.trim().startsWith("₹")) return value;
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const durationLabel = (item) =>
  item?.label ||
  item?.name ||
  item?.duration ||
  item?.title ||
  (item?.months != null ? `${item.months} Month` : "");

const durationValue = (item) =>
  item?.value ?? item?.id ?? item?.months ?? durationLabel(item);

const SelectPlan = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const plan = useSelector(selectBuyNowPlan);
  const [cartUpdate, { isLoading: isUpdating }] = useCartUpdateMutation();
  const durations = useMemo(() => asList(plan?.durations), [plan]);
  const [duration, setDuration] = useState("");
  const [quantity, setQuantity] = useState(1);

  const cartPlan = plan?.cart_plan;
  const pricing = plan?.pricing_summary || plan?.order_summary || {};

  useEffect(() => {
    dispatch(hydrateBuyNowPlan());
  }, [dispatch]);

  useEffect(() => {
    if (!plan) return;
    const defaultDuration =
      plan.selected_duration ||
      cartPlan?.billing_period ||
      plan.default_duration ||
      durationLabel(durations[0]) ||
      durationValue(durations[0]) ||
      "";
    setDuration(String(defaultDuration));
    setQuantity(
      Number(cartPlan?.quantity) ||
        Number(plan.default_quantity) ||
        Number(plan.order_summary?.quantity) ||
        1,
    );
  }, [plan?.plan_id, plan?.id, plan?.default_quantity, cartPlan?.quantity]);

  const selectedDuration = useMemo(() => {
    if (!durations.length) return null;
    return (
      durations.find(
        (item) =>
          String(durationValue(item)) === String(duration) ||
          String(durationLabel(item)) === String(duration),
      ) || durations[0]
    );
  }, [durations, duration]);

  const planName = cartPlan?.name || plan?.name || "Plan";
  const summaryDuration =
    durationLabel(selectedDuration) ||
    duration ||
    cartPlan?.billing_period ||
    plan?.default_duration ||
    "";
  const displayQty = Number(cartPlan?.quantity) || Number(quantity) || 1;
  const lineTotal =
    pricing?.subtotal ?? cartPlan?.total_price ?? plan?.price ?? 0;
  const totalAmount = pricing?.total_amount ?? lineTotal;

  const handleCartUpdate = async (nextQty) => {
    const planId = plan?.plan_id ?? plan?.id ?? cartPlan?.id;
    const qty = Math.max(1, Number(nextQty) || 1);
    setQuantity(qty);

    if (!planId) {
      showToast("Plan not found.", "error");
      return;
    }

    try {
      const res = await cartUpdate({
        plan_id: planId,
        quantity: qty,
      }).unwrap();

      if (!res?.success || !res?.data) {
        showToast(res?.message || "Unable to update cart.", "error");
        return;
      }

      const updatedPlan = res.data.plan || {};
      const pricingSummary = res.data.pricing_summary || {};

      dispatch(
        setBuyNowPlan({
          ...plan,
          plan_id: updatedPlan.id ?? planId,
          name: updatedPlan.name || plan.name,
          default_quantity: updatedPlan.quantity ?? qty,
          price: updatedPlan.total_price ?? plan.price,
          cart_plan: updatedPlan,
          pricing_summary: pricingSummary,
        }),
      );
      setQuantity(Number(updatedPlan.quantity) || qty);
    } catch (err) {
      showToast(
        err?.data?.message || "Unable to update cart. Please try again.",
        "error",
      );
    }
  };

  // Saved on the plan so the checkout page can send it, and so a quantity
  // update doesn't reset the dropdown.
  const handleDurationChange = (value) => {
    setDuration(value);
    const item = durations.find((d) => String(durationValue(d)) === value);
    dispatch(
      setBuyNowPlan({
        ...plan,
        selected_duration: durationLabel(item) || value,
      }),
    );
  };

  // The order is submitted from the checkout page, which has the user's details.
  const handleCheckout = () => {
    dispatch(
      setBuyNowPlan({ ...plan, selected_duration: String(summaryDuration) }),
    );
    router.push("/my-cart/checkout");
  };

  if (!plan) {
    return (
      <section className="select-plan-section position-relative">
        <div className="container py-5 text-center">
          <h2 className="your-cart-heading">Your Cart</h2>
          <p className="mt-3">Your cart is empty.</p>
          <Link href="/tizzy-mail" className="buy-now d-inline-block mt-3">
            Browse Plans
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="select-plan-section position-relative">
      <div className="container">
        <h2 className="your-cart-heading">Your Cart</h2>
        <div className="cart-progress">
          <div className="step-wrapper">
            <div className="step active">Select Plan</div>
            <div className="step">Checkout</div>
            <div className="step">Payment</div>
          </div>
          <button
            type="button"
            className="back-btn"
            onClick={() => router.back()}
          >
            <IoMdArrowBack /> Back
          </button>
        </div>
        <div className="row mt-40">
          <div className="col-lg-6">
            <div className="cart-plan-box">
              <h3 className="plan-box-title div-text mb-0">
                {planName}
                {plan.storage ? ` (${plan.storage})` : ""}
              </h3>
              <div className="plan-controls d-flex">
                <div className="d-flex gap-4 control-box">
                  <div className="control-group">
                    <label className="control-label">Plan Duration</label>
                    <select
                      className="plan-duration-select"
                      value={duration}
                      onChange={(e) => handleDurationChange(e.target.value)}
                    >
                      {durations.length > 0 ? (
                        durations.map((item, index) => {
                          const label = durationLabel(item);
                          const value = String(durationValue(item) || label);
                          return (
                            <option key={`${value}-${index}`} value={value}>
                              {label}
                            </option>
                          );
                        })
                      ) : (
                        <option value={duration || "12 Months"}>
                          {duration || "12 Months"}
                        </option>
                      )}
                    </select>
                  </div>

                  <div className="control-group">
                    <label className="control-label">Mailboxes</label>
                    <div className="qty-wrapper ">
                      <button
                        type="button"
                        className="qty-btn minus"
                        disabled={isUpdating || displayQty <= 1}
                        onClick={() => handleCartUpdate(displayQty - 1)}
                      >
                        −
                      </button>
                      <input
                        type="number"
                        className="qty-input"
                        value={quantity}
                        min="1"
                        disabled={isUpdating}
                        onChange={(e) =>
                          setQuantity(Math.max(1, Number(e.target.value) || 1))
                        }
                        onBlur={() => {
                          if (quantity !== displayQty) {
                            handleCartUpdate(quantity);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="qty-btn plus"
                        disabled={isUpdating}
                        onClick={() => handleCartUpdate(displayQty + 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
                <div className="plan-price-display">
                  <span className="price-currency">₹</span>
                  <span className="price-amount">
                    {Number(lineTotal || 0).toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="order-summary-box">
              <h3 className="summary-title">Order Summary</h3>
              <div className="plan-controls">
                <div className="summary-item-header">
                  <span className="item-name">{planName}</span>
                  <span className="item-price">
                    {`${displayQty} Mailbox${displayQty > 1 ? "es" : ""}`}
                  </span>
                </div>

                <div className="summary-item">
                  <span className="item-description">
                    {summaryDuration
                      ? `${summaryDuration} Plan`
                      : "Selected Plan"}
                  </span>
                  <span className="item-price-value">
                    {formatMoney(lineTotal)}
                  </span>
                </div>

                <div className="subtotal-section">
                  <span className="subtotal-label">Subtotal</span>
                  <span className="subtotal-amount">
                    {formatMoney(lineTotal)}
                  </span>
                </div>

                <p className="gst-info">
                  {pricing?.tax_breakdown?.total_tax != null
                    ? `GST: ${formatMoney(pricing.tax_breakdown.total_tax)} · Total: ${formatMoney(totalAmount)}`
                    : "GST calculated at checkout"}
                </p>

                <button
                  type="button"
                  className="checkout-btn"
                  onClick={handleCheckout}
                  disabled={isUpdating}
                >
                  <span>Continue to Secure Checkout</span>
                </button>

                <div className="guarantee-badge">
                  <BsShieldFillCheck fill="#32a953" />
                  <span>30 days money back guarantee</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SelectPlan;
