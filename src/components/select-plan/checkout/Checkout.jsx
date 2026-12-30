"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "@/components/select-plan/checkout/Checkout.module.css";
import selectPlanStyles from "@/components/select-plan/SelectPlan.module.css";
import { useSearchGstinMutation } from "@/redux/apis/signupApi";
import { useToast } from "@/custom-hooks/toast/ToastProvider";
import { RiGlobalLine, RiQuestionLine } from "react-icons/ri";
import {
  useCheckoutMutation,
  useCheckDomainRequestMutation,
  useGetCheckoutDetailsQuery,
  useUpdateCheckoutDetailsMutation,
  useVerifyCheckoutPaymentMutation,
} from "@/redux/apis/checkoutApi";
import { useRouter } from "next/router";
import { IoMdArrowBack } from "react-icons/io";
import { FaCross } from "react-icons/fa";
import { RxCross2 } from "react-icons/rx";
import {
  useApplyCouponMutation,
  useRemoveCouponMutation,
} from "@/redux/apis/couponApi";

const initialState = {
  full_name: "",
  email: "",
  mobile: "",
  gstin: "",
  company_name: "",
  company_address: "",
  city: "",
  country: "",
  state: "",
  zip_code: "",
  pan_no: "",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
const PROVIDER_TWO_DOMAIN_SUFFIX = ".onmicrosoft.com";
const CHECKOUT_PLAN_STORAGE_KEY = "tizzy-checkout-plan";
const DOMAIN_REGEX = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
const SIMPLE_DOMAIN_REGEX = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;

const isDomainValid = (domain, providerId) => {
  const normalizedDomain = domain.trim().toLowerCase();

  if (Number(providerId) === 2) {
    return SIMPLE_DOMAIN_REGEX.test(normalizedDomain);
  }

  return DOMAIN_REGEX.test(normalizedDomain);
};
let razorpayScriptPromise;

const ensureRazorpayLoaded = () => {
  if (typeof window === "undefined") {
    return Promise.reject(
      new Error("Razorpay is only available in a browser."),
    );
  }
  if (window.Razorpay) return Promise.resolve(window.Razorpay);

  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = RAZORPAY_SCRIPT_URL;
      script.async = true;
      script.onload = () => {
        if (window.Razorpay) {
          resolve(window.Razorpay);
        } else {
          razorpayScriptPromise = null;
          reject(new Error("Razorpay failed to initialize."));
        }
      };
      script.onerror = () => {
        razorpayScriptPromise = null;
        reject(new Error("Could not load Razorpay."));
      };
      document.body.appendChild(script);
    });
  }

  return razorpayScriptPromise;
};

const formatMoney = (value, symbol = "₹") =>
  `${symbol}${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const normalizeMobile = (value) =>
  value.replace(/[\s-]/g, "").replace(/^\+91/, "");

const capitalize = (value) => {
  const text = String(value || "").trim();
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const Checkout = () => {
  const [applyCoupon, { isLoading: isApplyingCoupon }] =
    useApplyCouponMutation();
  const [removeCoupon, { isLoading: isRemovingCoupon }] =
    useRemoveCouponMutation();
  const [searchGstin, { isLoading: isSearching }] = useSearchGstinMutation();
  const [checkout, { isLoading: isCheckingout }] = useCheckoutMutation();
  const [verifyCheckoutPayment, { isLoading: isVerifyingPayment }] =
    useVerifyCheckoutPaymentMutation();
  const [checkDomainRequest] = useCheckDomainRequestMutation();
  const {
    data: checkoutResponse,
    isLoading: isCheckoutLoading,
    isError: isCheckoutError,
    error: checkoutError,
  } = useGetCheckoutDetailsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [updateCheckoutDetails, { isLoading: isUpdating }] =
    useUpdateCheckoutDetailsMutation();

  const { showToast } = useToast();
  const router = useRouter();

  const checkoutData = checkoutResponse?.data;
  const cart = checkoutData?.cart || null;
  const orderSummary = checkoutData?.order_summary || null;
  const checkoutUser = checkoutData?.user || null;
  const isProviderTwo = Number(cart?.provider_id) === 2;

  const [userDetails, setUserDetails] = useState(initialState);
  const [errors, setErrors] = useState({});
  const [domainInput, setDomainInput] = useState("");
  const [domainCheck, setDomainCheck] = useState(null);
  const [selectedDomains, setSelectedDomains] = useState([]);
  const [showCompanyDetails, setShowCompanyDetails] = useState(false);
  const [isValidGstIn, setIsValidGstIn] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState("");
  const [prefilledPlanKey, setPrefilledPlanKey] = useState(null);
  const updateTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (updateTimeoutRef.current) clearTimeout(updateTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const domain = domainInput.trim().toLowerCase();

    if (!domain || isProviderTwo || !DOMAIN_REGEX.test(domain)) return;

    let isCurrent = true;

    const timeoutId = setTimeout(async () => {
      try {
        const response = await checkDomainRequest({
          domain_name: domain,
          plan_id: cart?.plan_id,
        }).unwrap();

        if (!isCurrent) return;

        const result = response?.data || response;

        setDomainCheck({
          domain,
          status:
            response?.success !== false && result?.available === true
              ? "available"
              : "unavailable",
          message:
            response?.message ||
            result?.message ||
            "This domain is not available for this plan.",
        });
      } catch (error) {
        if (!isCurrent) return;

        setDomainCheck({
          domain,
          status: "error",
          message:
            error?.data?.message || "Could not check domain availability.",
        });
      }
    }, 500);

    return () => {
      isCurrent = false;
      clearTimeout(timeoutId);
    };
  }, [
    domainInput,
    checkDomainRequest,
    cart?.plan_id,
    cart?.provider_id,
    isProviderTwo,
  ]);

  const currentPlanKey =
    cart?.plan_id == null ? null : `${cart?.provider_id || ""}:${cart.plan_id}`;
  if (
    checkoutData &&
    currentPlanKey &&
    prefilledPlanKey !== currentPlanKey
  ) {
    const storedPlanKey =
      typeof window !== "undefined"
        ? window.sessionStorage.getItem(CHECKOUT_PLAN_STORAGE_KEY)
        : null;
    const planChanged = Boolean(
      storedPlanKey && storedPlanKey !== currentPlanKey,
    );

    if (planChanged) {
      setSelectedDomains([]);
      setDomainInput("");
      setDomainCheck(null);
    } else {
      const savedDomains = cart?.domain_names ?? cart?.domain_name;
      if (savedDomains) {
        setSelectedDomains(
          (Array.isArray(savedDomains) ? savedDomains : [savedDomains])
            .filter(Boolean)
            .map((domain) =>
              isProviderTwo
                ? String(domain)
                    .replace(/\.onmicrosoft\.com$/i, "")
                    .toLowerCase()
                : domain,
            ),
        );
      }
    }

    if (!prefilledPlanKey) {
      const cartDiscount = Number(cart?.discount_amount) || 0;
      if (cart?.promo_code && cartDiscount > 0) {
        const code = String(cart.promo_code).trim().toUpperCase();
        setPromoCode(code);
        setAppliedCouponCode(code);
      }

      if (checkoutUser) {
        const hasCompany = Boolean(
          checkoutUser.add_company && checkoutUser.gstin,
        );

        setUserDetails((prev) => ({
          ...prev,
          full_name: checkoutUser.full_name || "",
          email: checkoutUser.email || "",
          mobile: checkoutUser.phone_number || "",
          gstin: checkoutUser.gstin || "",
          company_name: checkoutUser.company_name || "",
          company_address: checkoutUser.company_address || "",
        }));

        if (hasCompany) {
          setShowCompanyDetails(true);
          setIsValidGstIn(true);
        }
      }
    }

    setPrefilledPlanKey(currentPlanKey);
  }

  useEffect(() => {
    if (currentPlanKey) {
      window.sessionStorage.setItem(CHECKOUT_PLAN_STORAGE_KEY, currentPlanKey);
    }
  }, [currentPlanKey]);

  const planId = cart?.plan_id;
  const planName = orderSummary?.item_name || cart?.plan_name || "Plan";
  const quantity = Number(orderSummary?.quantity ?? cart?.quantity) || 1;
  const quantityLabel =
    orderSummary?.quantity_label || cart?.quantity_label || "";
  const currencySymbol =
    orderSummary?.currency_symbol || cart?.currency_symbol || "₹";
  const durationRaw =
    orderSummary?.duration ||
    cart?.duration ||
    (typeof router.query.duration === "string" ? router.query.duration : "") ||
    "";
  const durationLabel = capitalize(durationRaw);
  const subtotal = orderSummary?.subtotal ?? cart?.subtotal ?? 0;
  const discount =
    Number(orderSummary?.discount_amount ?? cart?.discount_amount) || 0;
  const discountedSubtotal = Math.max((Number(subtotal) || 0) - discount, 0);
  const tax = orderSummary?.gst_amount ?? cart?.gst_amount;
  const total = orderSummary?.total_amount ?? cart?.total_amount ?? subtotal;
  const taxNote =
    orderSummary?.tax_note ||
    cart?.tax_note ||
    "Taxes (GST 18%) calculated at payment";
  const guaranteeBadge =
    orderSummary?.guarantee_badge ||
    cart?.guarantee_badge ||
    "30 days money back guarantee";
  const hasCoupon = Boolean(appliedCouponCode);

  const getDomainPayload = (domains) =>
    isProviderTwo
      ? domains.map((domain) => `${domain}${PROVIDER_TWO_DOMAIN_SUFFIX}`)
      : domains[0];

  const buildUpdatePayload = (details, domains) => ({
    domain_name: getDomainPayload(domains),
    name: details.full_name.trim(),
    email: details.email.trim(),
    phone: normalizeMobile(details.mobile),
    gstin: details.gstin.trim(),
  });

  const scheduleCheckoutUpdate = (details, domain) => {
    if (!domain.length) return;

    if (updateTimeoutRef.current) clearTimeout(updateTimeoutRef.current);

    updateTimeoutRef.current = setTimeout(async () => {
      try {
        await updateCheckoutDetails(
          buildUpdatePayload(details, domain),
        ).unwrap();
      } catch (error) {
        showToast(error?.data?.message || "Could not update details.", "error");
      }
    }, 2000);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextValue = name === "gstin" ? value.toUpperCase() : value;

    const nextDetails = {
      ...userDetails,
      [name]: nextValue,
    };

    setUserDetails(nextDetails);
    setErrors((prev) => ({ ...prev, [name]: "" }));

    if (name === "gstin") {
      setIsValidGstIn(false);
    }

    scheduleCheckoutUpdate(nextDetails, selectedDomains);
  };

  const handleAddDomain = async (e) => {
    e.preventDefault();
    if (isUpdating) return;

    const domain = domainInput.trim().toLowerCase();

    if (!isDomainValid(domain, cart?.provider_id)) {
      showToast(
        isProviderTwo
          ? "Enter a domain name without dots or .com."
          : "Enter a valid domain, e.g. example.com.",
        "error",
      );
      return;
    }

    if (selectedDomains.includes(domain)) {
      showToast("This domain has already been added.", "error");
      return;
    }

    if (isProviderTwo && selectedDomains.length >= 3) {
      showToast("You can add up to 3 domains for this provider.", "error");
      return;
    }

    if (domainCheck?.domain !== domain || domainCheck?.status !== "available") {
      showToast("Wait for the domain availability check to complete.", "error");
      return;
    }

    if (updateTimeoutRef.current) clearTimeout(updateTimeoutRef.current);

    try {
      const nextDomains = isProviderTwo
        ? [...selectedDomains, domain]
        : [domain];
      const res = await updateCheckoutDetails(
        buildUpdatePayload(userDetails, nextDomains),
      ).unwrap();

      if (res?.success === false) {
        showToast(res?.message || "Could not add domain.", "error");
        return;
      }

      setSelectedDomains(nextDomains);
      setDomainInput("");
      showToast(res?.message || "Domain added.", "success");
    } catch (error) {
      showToast(error?.data?.message || "Could not add domain.", "error");
    }
  };

  const handleRemoveDomain = (domain) =>
    setSelectedDomains((prev) => prev.filter((item) => item !== domain));

  const handleDomainInputChange = (e) => {
    const value = e.target.value;
    const domain = value.trim().toLowerCase();

    setDomainInput(value);

    if (!domain) {
      setDomainCheck(null);
      return;
    }

    if (isProviderTwo) {
      const valid = isDomainValid(domain, cart?.provider_id);
      setDomainCheck({
        domain,
        status: valid ? "available" : "invalid",
        message: valid
          ? "Domain name is valid."
          : "Enter a domain name without dots or .com.",
      });
      return;
    }

    if (!DOMAIN_REGEX.test(domain)) {
      setDomainCheck({
        domain,
        status: "invalid",
        message: "Enter a full domain, e.g. example.com.",
      });
      return;
    }

    setDomainCheck({ domain, status: "checking" });
  };

  const handleApplyCoupon = async () => {
    if (isApplyingCoupon) return;

    const code = promoCode.trim();
    if (!code) {
      showToast("Enter a coupon code.", "error");
      return;
    }

    try {
      const res = await applyCoupon({ coupon_code: code }).unwrap();

      if (res?.success === false) {
        showToast(res?.message || "Invalid coupon.", "error");
        return;
      }

      const nextCode = String(
        res?.data?.coupon_code ||
          res?.data?.promo_code ||
          res?.data?.cart?.promo_code ||
          code,
      )
        .trim()
        .toUpperCase();
      setPromoCode("");
      setAppliedCouponCode(nextCode);
      showToast(res?.message || "Coupon applied.", "success");
    } catch (error) {
      showToast(error?.data?.message || "Could not apply coupon.", "error");
    }
  };

  const handleCouponKeyDown = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    handleApplyCoupon();
  };

  const handleRemoveCoupon = async () => {
    if (isRemovingCoupon || !appliedCouponCode) return;

    const code = appliedCouponCode;
    setAppliedCouponCode("");
    setPromoCode("");

    try {
      const res = await removeCoupon({
        coupon_code: code,
      }).unwrap();

      if (res?.success === false) {
        setAppliedCouponCode(code);
        showToast(res?.message || "Could not remove coupon.", "error");
        return;
      }

      showToast(res?.message || "Coupon removed.", "success");
    } catch (error) {
      setAppliedCouponCode(code);
      showToast(error?.data?.message || "Could not remove coupon.", "error");
    }
  };

  const handleSearchGstin = async () => {
    if (!userDetails.gstin.trim()) {
      showToast("Please enter a GSTIN.", "error");
      return;
    }

    try {
      const res = await searchGstin({
        body: { gstin: userDetails.gstin.trim() },
      }).unwrap();

      if (res?.success) {
        const d = res?.data || {};

        setIsValidGstIn(true);
        setErrors((prev) => ({ ...prev, gstin: "" }));
        setUserDetails((prev) => ({
          ...prev,
          company_name: d.company_name || "",
          company_address: d.company_address || "",
          city: d.city || "",
          country: d.country || "",
          state: d.state || "",
          zip_code: d.pincode || "",
          pan_no: d.pan_no || "",
        }));

        showToast("GSTIN details fetched.", "success");
      } else {
        setIsValidGstIn(false);
        showToast(res?.message || "Invalid GSTIN.", "error");
      }
    } catch (error) {
      setIsValidGstIn(false);
      showToast(
        error?.data?.message || "Could not fetch GSTIN details.",
        "error",
      );
    }
  };

  // Stops Enter in the GSTIN box from submitting the whole checkout.
  const handleGstinKeyDown = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (!isSearching) handleSearchGstin();
  };

  const validate = () => {
    const next = {};

    if (!userDetails.full_name.trim()) {
      next.full_name = "Full name is required.";
    }
    if (!EMAIL_REGEX.test(userDetails.email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!MOBILE_REGEX.test(normalizeMobile(userDetails.mobile))) {
      next.mobile = "Enter a valid 10-digit mobile number.";
    }
    if (showCompanyDetails && !isValidGstIn) {
      next.gstin = "Enter your GSTIN and click Search to verify it.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (isCheckingout) return;

    if (!planId) {
      showToast("Plan not found.", "error");
      return;
    }
    if (!selectedDomains.length) {
      showToast("Please add a domain first.", "error");
      return;
    }
    if (!validate()) return;

    // Company fields are sent only for a verified GSTIN.
    const hasCompany = showCompanyDetails && isValidGstIn;

    try {
      const res = await checkout({
        plan_id: planId,
        domain_name: getDomainPayload(selectedDomains),
        quantity,
        duration: String(durationRaw || durationLabel),
        full_name: userDetails.full_name.trim(),
        email: userDetails.email.trim(),
        phone_number: normalizeMobile(userDetails.mobile),
        add_company: hasCompany,
        gstin: hasCompany ? userDetails.gstin.trim() : "",
        company_name: hasCompany ? userDetails.company_name : "",
        company_address: hasCompany ? userDetails.company_address : "",
        promo_code: appliedCouponCode || promoCode.trim(),
      }).unwrap();

      if (res?.success !== true) {
        showToast(res?.message || "Checkout failed.", "error");
        return;
      }

      const order = res?.data;
      const razorpay = order?.razorpay;
      if (!order?.order_id || !razorpay?.key || !razorpay?.order_id) {
        showToast(
          "Payment details were missing from the checkout response.",
          "error",
        );
        return;
      }

      const RazorpayCheckout = await ensureRazorpayLoaded();
      const razorpayCheckout = new RazorpayCheckout({
        key: razorpay.key,
        amount: razorpay.amount,
        currency: razorpay.currency,
        name: razorpay.name,
        description: razorpay.description,
        order_id: razorpay.order_id,
        prefill: razorpay.prefill,
        notes: razorpay.notes,
        handler: async (paymentResponse) => {
          try {
            const verification = await verifyCheckoutPayment({
              order_id: order.order_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_order_id: razorpay.order_id,
              razorpay_signature: paymentResponse.razorpay_signature,
            }).unwrap();

            if (verification?.success === true) {
              showToast(
                verification?.message || "Payment successful.",
                "success",
              );
              router.push("/");
            } else {
              showToast(
                verification?.message || "Payment verification failed.",
                "error",
              );
            }
          } catch (error) {
            showToast(
              error?.data?.message || "Payment verification failed.",
              "error",
            );
          }
        },
        theme: { color: "#3399cc" },
        modal: {
          ondismiss: () => {
            showToast("Payment was cancelled.", "error");
          },
        },
      });

      razorpayCheckout.on("payment.failed", (paymentFailure) => {
        showToast(
          paymentFailure?.error?.description || "Payment failed.",
          "error",
        );
      });
      razorpayCheckout.open();
    } catch (error) {
      showToast(
        error?.data?.message || error?.message || "Checkout failed.",
        "error",
      );
    }
  };

  const lockedClass = selectedDomains.length ? "" : "disabled-section";
  const gstinReady = !showCompanyDetails || isValidGstIn;
  const canCheckout = Boolean(selectedDomains.length) && gstinReady;

  const readOnlyStyle = { backgroundColor: "#f8f9fa", cursor: "not-allowed" };

  if (isCheckoutLoading || (!checkoutResponse && !isCheckoutError)) {
    return (
      <section
        className={`${styles.checkoutSection} ${selectPlanStyles.selectPlanSection} position-relative`}
      >
        <div className="container py-5 text-center">
          <h2
            className={`${selectPlanStyles.yourCartHeading} ${styles.checkoutHeading}`}
          >
            Your Cart
          </h2>
          <p className="mt-3">Loading checkout...</p>
        </div>
      </section>
    );
  }

  if (!cart || !orderSummary) {
    return (
      <section
        className={`${styles.checkoutSection} ${selectPlanStyles.selectPlanSection} position-relative`}
      >
        <div className="container py-5 text-center">
          <h2
            className={`${selectPlanStyles.yourCartHeading} ${styles.checkoutHeading}`}
          >
            Your Cart
          </h2>
          <p className="mt-3">
            {isCheckoutError
              ? checkoutError?.data?.message || "Unable to load checkout."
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
    <section
      className={`${styles.checkoutSection} ${selectPlanStyles.selectPlanSection} position-relative`}
    >
      <div className="container">
        <h2
          className={`${selectPlanStyles.yourCartHeading} ${styles.checkoutHeading}`}
        >
          Your Cart
        </h2>

        <div className={selectPlanStyles.cartProgress}>
          <div className={selectPlanStyles.stepWrapper}>
            <div className={selectPlanStyles.step}>Select Plan</div>
            <div
              className={`${selectPlanStyles.step} ${selectPlanStyles.stepActive}`}
            >
              Checkout
            </div>
            <div className={selectPlanStyles.step}>Payment</div>
          </div>
          <div
            className={selectPlanStyles.backBtn}
            onClick={() => router.back()}
          >
            {" "}
            <IoMdArrowBack /> Back
          </div>
        </div>

        <div className="row mt-40">
          <div className="col-lg-8 col-md-7 col-12">
            <div
              className={`${selectPlanStyles.cartPlanBox} mb-30`}
              id="domain-setup-box"
            >
              <h3 className={`${selectPlanStyles.planBoxTitle} div-text mb-0`}>
                <RiGlobalLine /> Set Up Business Email on Your Domain
              </h3>

              <div className={styles.domainSection}>
                {selectedDomains.length > 0 && (
                  <div id="selected-domain-container">
                    {selectedDomains.map((domain) => (
                      <div key={domain} className="selected-domain-bar">
                        <span className="selected-domain-name">
                          {domain}
                          {isProviderTwo && PROVIDER_TWO_DOMAIN_SUFFIX}
                        </span>
                        <i
                          className="fa fa-trash-o delete-domain-btn"
                          title="Delete Domain"
                          onClick={() => handleRemoveDomain(domain)}
                        />
                      </div>
                    ))}
                  </div>
                )}
                {(!selectedDomains.length ||
                  (isProviderTwo && selectedDomains.length < 3)) && (
                  <div id="domain-input-container">
                    <form
                      id="domain-form"
                      className={styles.domainBox}
                      onSubmit={handleAddDomain}
                    >
                      <div
                        className={`${styles.domainInput} position-relative w-100`}
                      >
                        <i className="fa fa-globe search-icon-input" />
                        <input
                          type="text"
                          name="domain_name"
                          id="domain_name"
                          placeholder={
                            isProviderTwo
                              ? "Enter domain name"
                              : "Enter Domain Name (e.g. example.com)"
                          }
                          autoComplete="off"
                          className="form-control"
                          value={domainInput}
                          onChange={handleDomainInputChange}
                          style={{
                            height: "55px",
                            borderRadius: "10px",
                            minWidth: 0,
                          }}
                        />
                        {isProviderTwo && (
                          <span
                            className="text-muted pe-3"
                            style={{ whiteSpace: "nowrap", flexShrink: 0 }}
                          >
                            {PROVIDER_TWO_DOMAIN_SUFFIX}
                          </span>
                        )}
                      </div>
                      <button
                        type="submit"
                        className={styles.domainBtn}
                        disabled={
                          isUpdating ||
                          domainCheck?.domain !==
                            domainInput.trim().toLowerCase() ||
                          domainCheck?.status !== "available"
                        }
                      >
                        {isUpdating ? "Adding..." : "Add"}
                      </button>
                    </form>
                    {domainCheck && (
                      <div
                        className={`mt-2 small ${
                          domainCheck.status === "available"
                            ? "text-success"
                            : domainCheck.status === "checking"
                              ? "text-muted"
                              : "text-danger"
                        }`}
                        aria-live="polite"
                      >
                        {domainCheck.status === "checking"
                          ? "Checking domain availability..."
                          : domainCheck.status === "available"
                            ? domainCheck.message || "Domain is valid."
                            : domainCheck.message}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div
              className={`account-card ${styles.cardBg} ${lockedClass}`}
              id="account-section"
            >
              <div className={styles.registerBox}>
                <form
                  className={styles.dashboardForm}
                  id="checkout-form"
                  onSubmit={handleCheckout}
                  noValidate
                >
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="full_name">
                        Full Name <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="full_name"
                        id="full_name"
                        autoComplete="name"
                        value={userDetails.full_name}
                        onChange={handleChange}
                      />
                      <div className="text-danger">{errors.full_name}</div>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label" htmlFor="email">
                        Email address <span className="text-danger">*</span>
                      </label>
                      <input
                        type="email"
                        className="form-control"
                        name="email"
                        id="email"
                        autoComplete="email"
                        value={userDetails.email}
                        onChange={handleChange}
                      />
                      <div className="text-danger">{errors.email}</div>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label" htmlFor="mobile">
                        Phone number <span className="text-danger">*</span>
                      </label>
                      <div className="input-group">
                        <input
                          type="tel"
                          id="mobile"
                          className="js-states form-control"
                          placeholder="Phone Number"
                          name="mobile"
                          autoComplete="tel"
                          value={userDetails.mobile}
                          onChange={handleChange}
                        />
                      </div>
                      <div className="text-danger">{errors.mobile}</div>
                    </div>

                    <div className="col-12">
                      <div className="form-check">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="companyDetails"
                          name="add_company_details"
                          checked={showCompanyDetails}
                          onChange={(e) =>
                            setShowCompanyDetails(e.target.checked)
                          }
                        />
                        <label
                          className="form-check-label"
                          htmlFor="companyDetails"
                        >
                          Add company details
                        </label>
                      </div>
                    </div>

                    {showCompanyDetails && (
                      <div className="col-12" id="gstin_fields">
                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label" htmlFor="gstin">
                              GSTIN <span className="text-danger">*</span>
                            </label>
                            <div className={styles.inputGroup}>
                              <input
                                type="text"
                                className="form-control"
                                name="gstin"
                                id="gstin"
                                placeholder="Enter 15 digit GSTIN"
                                maxLength={15}
                                value={userDetails.gstin}
                                onChange={handleChange}
                                onKeyDown={handleGstinKeyDown}
                                readOnly={isSearching}
                                style={{
                                  textTransform: "uppercase",
                                  height: "45px",
                                  borderTopRightRadius: "0",
                                  borderBottomRightRadius: "0",
                                  borderRight: "0",
                                }}
                              />
                              <button
                                className="btn btn-outline-primary"
                                type="button"
                                id="search-gstin-btn"
                                onClick={handleSearchGstin}
                                disabled={isSearching}
                                style={{ borderRadius: "0 10px 10px 0" }}
                              >
                                {isSearching ? "Searching..." : "Search"}
                              </button>
                            </div>
                            <div className="text-danger">{errors.gstin}</div>
                          </div>

                          {isValidGstIn && (
                            <>
                              <div className="col-md-6">
                                <label className="form-label">
                                  Company Name
                                </label>
                                <input
                                  type="text"
                                  className="form-control"
                                  value={userDetails.company_name}
                                  readOnly
                                  style={readOnlyStyle}
                                />
                              </div>
                              <div className="col-md-12">
                                <label className="form-label">
                                  Company Address
                                </label>
                                <textarea
                                  className="form-control"
                                  value={userDetails.company_address}
                                  readOnly
                                  rows={2}
                                  style={readOnlyStyle}
                                />
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </div>

          <div className="col-lg-4 col-md-5 col-12">
            <div
              className={`${selectPlanStyles.orderSummaryBox} ${lockedClass}`}
              id="summary-section"
            >
              <h3 className={selectPlanStyles.summaryTitle}>Order Summary</h3>

              <div className={selectPlanStyles.planControls}>
                {selectedDomains.map((domain) => (
                  <div
                    key={domain}
                    className={`${selectPlanStyles.summaryItem} d-flex justify-content-between align-items-center`}
                  >
                    <span className="text-muted" style={{ fontSize: "0.9rem" }}>
                      {domain}
                      {isProviderTwo && PROVIDER_TWO_DOMAIN_SUFFIX}
                    </span>
                    <span style={{ cursor: "pointer" }}>
                      <RxCross2 onClick={() => handleRemoveDomain(domain)} />
                    </span>
                  </div>
                ))}

                <div className={selectPlanStyles.summaryItemHeader}>
                  <span className={selectPlanStyles.itemName}>{planName}</span>
                  <span className={selectPlanStyles.itemPrice}>
                    {quantityLabel.replace(/^\s*-\s*/, "") ||
                      `${quantity} Mailbox${quantity > 1 ? "es" : ""}`}
                  </span>
                </div>

                <div className={selectPlanStyles.summaryItem}>
                  <span className={selectPlanStyles.itemDescription}>
                    <span className="color-000000">{durationLabel}</span>
                  </span>
                  <span className={selectPlanStyles.itemPriceValue}>
                    {formatMoney(subtotal, currencySymbol)}
                  </span>
                </div>

                {hasCoupon && (
                  <>
                    <div className={selectPlanStyles.summaryItem}>
                      <span
                        className={`${selectPlanStyles.itemDescription} d-flex align-items-center gap-2`}
                      >
                        Coupon ({appliedCouponCode})
                        <RxCross2
                          role="button"
                          title="Remove coupon"
                          style={{
                            cursor: isRemovingCoupon ? "wait" : "pointer",
                            flexShrink: 0,
                          }}
                          onClick={handleRemoveCoupon}
                        />
                      </span>
                      <span
                        className={selectPlanStyles.itemPriceValue}
                        style={{ color: "#32a953" }}
                      >
                        -{formatMoney(discount, currencySymbol)}
                      </span>
                    </div>
                    <div className={selectPlanStyles.summaryItem}>
                      <span className={selectPlanStyles.itemDescription}>
                        Discounted Subtotal
                      </span>
                      <span className={selectPlanStyles.itemPriceValue}>
                        {formatMoney(discountedSubtotal, currencySymbol)}
                      </span>
                    </div>
                  </>
                )}

                <div className={selectPlanStyles.summaryItem}>
                  <div>
                    <span className={selectPlanStyles.itemDescription}>
                      Taxes (GST 18%)
                    </span>{" "}
                    <div className={styles.tooltipBox}>
                      <RiQuestionLine />
                      <span className={styles.tooltipText}>{taxNote}</span>
                    </div>
                  </div>
                  <span className={selectPlanStyles.itemPriceValue}>
                    {tax != null
                      ? formatMoney(tax, currencySymbol)
                      : "Calculated at payment"}
                  </span>
                </div>

                <div className={selectPlanStyles.subtotalSection}>
                  <span className={selectPlanStyles.subtotalLabel}>Total</span>
                  <span className={selectPlanStyles.subtotalAmount}>
                    {formatMoney(total, currencySymbol)}
                  </span>
                </div>

                <div className={`input-group ${styles.couponCode}`}>
                  <input
                    type="text"
                    className="form-control"
                    id="promo_code_input"
                    placeholder="Have a coupon code?"
                    aria-label="Coupon code"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    onKeyDown={handleCouponKeyDown}
                    disabled={isApplyingCoupon}
                  />
                  <button
                    className={styles.applyBtn}
                    id="apply-promo-btn"
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={isApplyingCoupon || !promoCode.trim()}
                  >
                    {isApplyingCoupon ? "..." : "Apply"}
                  </button>
                </div>

                <button
                  type="submit"
                  form="checkout-form"
                  className={selectPlanStyles.checkoutBtn}
                  id="secure-checkout-btn"
                  disabled={isCheckingout || !canCheckout}
                >
                  {isCheckingout && (
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                    />
                  )}
                  <span>
                    {isCheckingout
                      ? "Processing..."
                      : "Continue to Secure Checkout"}
                  </span>
                </button>

                <div className={selectPlanStyles.guaranteeBadge}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M12 1L3 6V12C3 18.6 12 24 12 24S21 18.6 21 12V6L12 1Z "
                      fill="#32a953"
                      stroke="#32a953"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M10 14L8 12M10 14L16 8"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>{guaranteeBadge}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {isVerifyingPayment && (
        <div
          className="modal d-block"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-verification-message"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)", zIndex: 1055 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content p-4">
              <div className="d-flex justify-content-center mb-3">
                <div className="spinner-border text-success" role="status">
                  <span className="visually-hidden">
                    Verifying your payment...
                  </span>
                </div>
              </div>
              <p
                id="payment-verification-message"
                className="text-center m-0 fs-5"
              >
                Verifying your payment.
                <br />
                Please wait and do not refresh the page.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Checkout;
