"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { BsShieldFillCheck } from "react-icons/bs";
import { IoMdArrowBack } from "react-icons/io";
import {
  useCartUpdateMutation,
  useGetCartQuery,
} from "@/redux/apis/cartUpdateApi";
import { useToast } from "@/custom-hooks/toast/ToastProvider";
import styles from "@/components/select-plan/SelectPlan.module.css";
import Cookies from "js-cookie";

const asList = (value) => (Array.isArray(value) ? value : []);

const formatMoney = (value, symbol = "₹") => {
  if (value === null || value === undefined || value === "")
    return `${symbol}0.00`;
  if (typeof value === "string" && value.trim().startsWith(symbol))
    return value;
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return `${symbol}${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const capitalize = (value) => {
  const text = String(value || "").trim();
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const durationLabel = (item) =>
  item?.label ||
  item?.name ||
  (item?.duration ? capitalize(item.duration) : "") ||
  item?.title ||
  item?.billing_period ||
  (item?.months != null
    ? `${item.months} Month${Number(item.months) === 1 ? "" : "s"}`
    : "");

const durationValue = (item) =>
  item?.value ??
  item?.id ??
  item?.months ??
  item?.duration ??
  durationLabel(item);

const normalizeCartItem = (item) => {
  if (!item || typeof item !== "object") return null;

  return {
    id: item.plan_id ?? item.id,
    cart_id: item.cart_id,
    name: item.plan_name || item.name || "",
    quantity: Number(item.quantity) || 1,
    quantity_label: item.quantity_label || "",
    duration: item.duration || item.billing_period || "",
    billing_period: item.duration || item.billing_period || "",
    storage: item.storage || "",
    unit_price: item.unit_price,
    domain_name: item.domain_name || "",
    tax_note: item.tax_note || "",
    guarantee_badge: item.guarantee_badge || "30 days money back guarantee",
    currency_symbol: item.currency_symbol || "₹",
  };
};

const pricingFromItem = (item) => {
  if (!item) return {};
  return {
    subtotal: item.subtotal,
    discount_amount: item.discount_amount,
    total_amount: item.total_amount,
    tax_breakdown:
      item.gst_amount != null ? { total_tax: item.gst_amount } : undefined,
  };
};

const readCart = (response) => {
  const data = response?.data;

  // Current API: data is an array of cart line items
  if (Array.isArray(data)) {
    const item = data[0];
    if (!item) {
      return { plan: null, pricing: {}, durations: [] };
    }

    const plan = normalizeCartItem(item);
    const duration = plan?.duration;

    return {
      plan,
      pricing: pricingFromItem(item),
      durations: duration
        ? [{ label: capitalize(duration), value: duration }]
        : [],
    };
  }

  if (!data || typeof data !== "object") {
    return { plan: null, pricing: {}, durations: [] };
  }

  const nested = data.cart && typeof data.cart === "object" ? data.cart : null;
  const source = data.plan ? data : nested || data;
  const listItem = asList(source.items)[0] || asList(source.cart_items)[0];
  const rawPlan =
    source.plan ||
    listItem?.plan ||
    listItem ||
    (data.plan_id || data.plan_name ? data : null);
  const plan = normalizeCartItem(rawPlan) || rawPlan;

  return {
    plan,
    pricing:
      source.pricing_summary ||
      nested?.pricing_summary ||
      data.pricing_summary ||
      pricingFromItem(rawPlan),
    durations: asList(source.durations || plan?.durations || data.durations),
  };
};

const SelectPlan = () => {
  const router = useRouter();
  const { showToast } = useToast();
  const [cartUpdate, { isLoading: isUpdating }] = useCartUpdateMutation();
  const {
    data: cartResponse,
    isLoading,
    isError,
    error,
  } = useGetCartQuery(undefined, { refetchOnMountOrArgChange: true });

  const {
    plan: cartPlan,
    pricing,
    durations,
  } = useMemo(() => readCart(cartResponse), [cartResponse]);

  const [duration, setDuration] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!cartPlan) return;
    setQuantity(Number(cartPlan.quantity) || 1);
  }, [cartPlan?.id, cartPlan?.quantity]);

  useEffect(() => {
    if (!cartPlan) return;
    const next =
      cartPlan.billing_period ||
      (cartPlan.duration_months != null
        ? `${cartPlan.duration_months} Months`
        : "") ||
      durationLabel(durations[0]) ||
      "";
    setDuration(String(next));
  }, [
    cartPlan?.id,
    cartPlan?.billing_period,
    cartPlan?.duration_months,
    durations,
  ]);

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

  const planName = cartPlan?.name || "Plan";
  const currencySymbol = cartPlan?.currency_symbol || "₹";
  const summaryDuration =
    durationLabel(selectedDuration) ||
    capitalize(duration) ||
    capitalize(cartPlan?.billing_period) ||
    (cartPlan?.duration_months != null
      ? `${cartPlan.duration_months} Months`
      : "");
  const displayQty = Number(quantity) || Number(cartPlan?.quantity) || 1;
  const lineTotal = pricing?.subtotal ?? cartPlan?.unit_price ?? 0;
  const totalAmount = pricing?.total_amount ?? lineTotal;
  const taxAmount = pricing?.tax_breakdown?.total_tax ?? null;
  const taxNote = cartPlan?.tax_note || "GST calculated at checkout";
  const guaranteeBadge =
    cartPlan?.guarantee_badge || "30 days money back guarantee";

  const handleCartUpdate = async (nextQty) => {
    const planId = cartPlan?.id;
    const qty = Math.max(1, Number(nextQty) || 1);
    const previousQty = quantity;
    setQuantity(qty);

    if (!planId) {
      setQuantity(previousQty);
      showToast("Plan not found.", "error");
      return;
    }

    try {
      const res = await cartUpdate({
        plan_id: planId,
        quantity: qty,
      }).unwrap();

      if (!res?.success || !res?.data) {
        setQuantity(previousQty);
        showToast(res?.message || "Unable to update cart.", "error");
        return;
      }

      const updated =
        res.data.plan ||
        (Array.isArray(res.data) ? res.data[0] : null) ||
        res.data;
      const updatedQty = Number(updated?.quantity);
      setQuantity(updatedQty || qty);
    } catch (err) {
      setQuantity(previousQty);
      showToast(
        err?.data?.message || "Unable to update cart. Please try again.",
        "error",
      );
    }
  };

  const handleDurationChange = (value) => {
    setDuration(value);
  };

  const handleCheckout = () => {
    if (Cookies.get("token")) {
      router.push({
        pathname: "/my-cart/checkout",
        query: summaryDuration
          ? { duration: String(summaryDuration) }
          : undefined,
      });
    } else {
      router.push({
        pathname: "/auth/login",
        query: { returnTo: "cart" },
      });
    }
  };

  if (isLoading || (!cartResponse && !isError)) {
    return (
      <section className={`${styles.selectPlanSection} position-relative`}>
        <div className="container py-5 text-center">
          <h2 className={styles.yourCartHeading}>Your Cart</h2>
          <p className="mt-3">Loading your cart...</p>
        </div>
      </section>
    );
  }

  if (!cartPlan) {
    return (
      <section className={`${styles.selectPlanSection} position-relative`}>
        <div className="container py-5 text-center">
          <h2 className={styles.yourCartHeading}>Your Cart</h2>
          <p className="mt-3">
            {isError
              ? error?.data?.message || "Unable to load your cart."
              : "Your cart is empty."}
          </p>
          <Link
            href="/tizzy-mail"
            className={`${styles.buyNow} d-inline-block mt-3`}
          >
            Browse Plans
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className={`${styles.selectPlanSection} position-relative`}>
      <div className="container">
        <h2 className={styles.yourCartHeading}>Your Cart</h2>
        <div className={styles.cartProgress}>
          <div className={styles.stepWrapper}>
            <div className={`${styles.step} ${styles.stepActive}`}>
              Select Plan
            </div>
            <div className={styles.step}>Checkout</div>
            <div className={styles.step}>Payment</div>
          </div>
          <button
            type="button"
            className={styles.backBtn}
            onClick={() => router.back()}
          >
            <IoMdArrowBack /> Back
          </button>
        </div>
        <div className="row mt-40">
          <div className="col-lg-6">
            <div className={styles.cartPlanBox}>
              <h3 className={`${styles.planBoxTitle} div-text mb-0`}>
                {planName}
              </h3>
              <div className={`${styles.planControls} d-flex`}>
                <div className={`d-flex gap-4 ${styles.controlBox}`}>
                  <div className={styles.controlGroup}>
                    <label className={styles.controlLabel}>Plan Duration</label>
                    <select
                      className={styles.planDurationSelect}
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
                        <option value={duration || summaryDuration}>
                          {duration || summaryDuration || "12 Months"}
                        </option>
                      )}
                    </select>
                  </div>

                  <div className={styles.controlGroup}>
                    <label className={styles.controlLabel}>Mailboxes</label>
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
                          if (quantity !== Number(cartPlan?.quantity || 1)) {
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
                <div className={styles.planPriceDisplay}>
                  <span className={styles.priceCurrency}>{currencySymbol}</span>
                  <span className={styles.priceAmount}>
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
            <div className={styles.orderSummaryBox}>
              <h3 className={styles.summaryTitle}>Order Summary</h3>
              <div className={styles.planControls}>
                <div className={styles.summaryItemHeader}>
                  <span className={styles.itemName}>{planName}</span>
                  <span className={styles.itemPrice}>
                    {cartPlan?.quantity_label?.replace(/^\s*-\s*/, "") ||
                      `${displayQty} Mailbox${displayQty > 1 ? "es" : ""}`}
                  </span>
                </div>

                <div className={styles.summaryItem}>
                  <span className={styles.itemDescription}>
                    {summaryDuration
                      ? `${summaryDuration} Plan`
                      : "Selected Plan"}
                  </span>
                  <span className={styles.itemPriceValue}>
                    {formatMoney(lineTotal, currencySymbol)}
                  </span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.itemDescription}>Subtotal</span>
                  <span className={styles.itemPriceValue}>
                    {formatMoney(lineTotal, currencySymbol)}
                  </span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.itemDescription}>
                    Taxes (GST 18%)
                  </span>
                  <span className={styles.itemPriceValue}>
                    {taxAmount != null
                      ? formatMoney(taxAmount, currencySymbol)
                      : "At checkout"}
                  </span>
                </div>

                <div className={styles.subtotalSection}>
                  <span className={styles.subtotalLabel}>Total</span>
                  <span className={styles.subtotalAmount}>
                    {formatMoney(totalAmount, currencySymbol)}
                  </span>
                </div>

                {taxAmount == null && (
                  <p className={styles.gstInfo}>{taxNote}</p>
                )}

                <button
                  type="button"
                  className={styles.checkoutBtn}
                  onClick={handleCheckout}
                  disabled={isUpdating}
                >
                  <span>Continue to Secure Checkout</span>
                </button>

                <div className={styles.guaranteeBadge}>
                  <BsShieldFillCheck fill="#32a953" />
                  <span>{guaranteeBadge}</span>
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
