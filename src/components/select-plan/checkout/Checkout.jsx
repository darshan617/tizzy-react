"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import styles from "@/components/select-plan/checkout/Checkout.module.css";
import { useSearchGstinMutation } from "@/redux/apis/signupApi";
import { useToast } from "@/custom-hooks/toast/ToastProvider";
import { RiGlobalLine, RiQuestionLine } from "react-icons/ri";
import { useCheckoutMutation } from "@/redux/apis/checkoutApi";
import { hydrateBuyNowPlan, selectBuyNowPlan } from "@/redux/slices/userSlice";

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

const DOMAIN_REGEX = /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;

const formatMoney = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

// Accepts "98765 43210", "+91-9876543210", etc.
const normalizeMobile = (value) =>
  value.replace(/[\s-]/g, "").replace(/^\+91/, "");

const Checkout = () => {
  const [searchGstin, { isLoading: isSearching }] = useSearchGstinMutation();
  const [checkout, { isLoading: isCheckingout }] = useCheckoutMutation();
  const { showToast } = useToast();
  const dispatch = useDispatch();
  const plan = useSelector(selectBuyNowPlan);

  const [userDetails, setUserDetails] = useState(initialState);
  const [errors, setErrors] = useState({});
  const [domainInput, setDomainInput] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("");
  const [showCompanyDetails, setShowCompanyDetails] = useState(false);
  const [isValidGstIn, setIsValidGstIn] = useState(false);
  const [promoCode, setPromoCode] = useState("");

  useEffect(() => {
    dispatch(hydrateBuyNowPlan());
  }, [dispatch]);

  const cartPlan = plan?.cart_plan;
  const pricing = plan?.pricing_summary || plan?.order_summary || {};
  const planId = plan?.plan_id ?? plan?.id ?? cartPlan?.id;
  const planName = cartPlan?.name || plan?.name || "Plan";
  const quantity =
    Number(cartPlan?.quantity) ||
    Number(plan?.default_quantity) ||
    Number(plan?.order_summary?.quantity) ||
    1;
  const firstDuration = plan?.durations?.[0];
  const duration =
    plan?.selected_duration ||
    cartPlan?.billing_period ||
    plan?.default_duration ||
    firstDuration?.label ||
    firstDuration?.name ||
    (firstDuration?.months != null ? `${firstDuration.months} Month` : "");
  const subtotal =
    pricing.subtotal ?? cartPlan?.total_price ?? plan?.price ?? 0;
  const tax = pricing.tax_breakdown?.total_tax;
  const total = pricing.total_amount ?? subtotal;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setUserDetails((prev) => ({
      ...prev,
      [name]: name === "gstin" ? value.toUpperCase() : value,
    }));
    setErrors((prev) => ({ ...prev, [name]: "" }));

    if (name === "gstin") {
      setIsValidGstIn(false);
    }
  };

  const handleAddDomain = (e) => {
    e.preventDefault();
    const domain = domainInput.trim().toLowerCase();

    if (!DOMAIN_REGEX.test(domain)) {
      showToast("Enter a full domain, e.g. example.com.", "error");
      return;
    }

    setSelectedDomain(domain);
    setDomainInput("");
  };

  const handleRemoveDomain = () => setSelectedDomain("");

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
    if (!selectedDomain) {
      showToast("Please add a domain first.", "error");
      return;
    }
    if (!validate()) return;

    // Company fields are sent only for a verified GSTIN.
    const hasCompany = showCompanyDetails && isValidGstIn;

    try {
      const res = await checkout({
        plan_id: planId,
        domain_name: selectedDomain,
        quantity,
        duration: String(duration),
        full_name: userDetails.full_name.trim(),
        email: userDetails.email.trim(),
        phone_number: normalizeMobile(userDetails.mobile),
        add_company: hasCompany,
        gstin: hasCompany ? userDetails.gstin.trim() : "",
        company_name: hasCompany ? userDetails.company_name : "",
        company_address: hasCompany ? userDetails.company_address : "",
        promo_code: promoCode.trim(),
      }).unwrap();

      if (res?.success) {
        showToast("Checkout successful.", "success");
      } else {
        showToast(res?.message || "Checkout failed.", "error");
      }
    } catch (error) {
      showToast(error?.data?.message || "Checkout failed.", "error");
    }
  };

  const lockedClass = selectedDomain ? "" : "disabled-section";
  const gstinReady = !showCompanyDetails || isValidGstIn;
  const canCheckout = Boolean(selectedDomain) && gstinReady;

  const readOnlyStyle = { backgroundColor: "#f8f9fa", cursor: "not-allowed" };

  if (!plan) {
    return (
      <section className="checkout-section select-plan-section position-relative">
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
    <section className="checkout-section select-plan-section position-relative">
      <div className="container">
        <h2 className="your-cart-heading">Your Cart</h2>

        <div className="cart-progress">
          <div className="step-wrapper">
            <div className="step">Select Plan</div>
            <div className="step active">Checkout</div>
            <div className="step">Payment</div>
          </div>
          <div className="back-btn">← Back</div>
        </div>

        <div className="row mt-40">
          <div className="col-lg-8 col-md-7 col-12">
            <div className="cart-plan-box mb-30" id="domain-setup-box">
              <h3 className="plan-box-title div-text mb-0">
                <RiGlobalLine /> Set Up Business Email on Your Domain
              </h3>

              <div className="domain-section">
                {selectedDomain ? (
                  <div id="selected-domain-container">
                    <div className="selected-domain-bar">
                      <span className="selected-domain-name">
                        {selectedDomain}
                      </span>
                      <i
                        className="fa fa-trash-o delete-domain-btn"
                        title="Delete Domain"
                        onClick={handleRemoveDomain}
                      />
                    </div>
                  </div>
                ) : (
                  <div id="domain-input-container">
                    <form
                      id="domain-form"
                      className="domain-box"
                      onSubmit={handleAddDomain}
                    >
                      <div className="domain-input position-relative w-100">
                        <i className="fa fa-globe search-icon-input" />
                        <input
                          type="text"
                          name="domain_name"
                          id="domain_name"
                          placeholder="Enter Domain Name (e.g. example.com)"
                          autoComplete="off"
                          className="form-control"
                          value={domainInput}
                          onChange={(e) => setDomainInput(e.target.value)}
                          style={{ height: "55px", borderRadius: "10px" }}
                        />
                      </div>
                      <button type="submit" className="domain-btn">
                        Add
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>

            <div
              className={`account-card card-bg ${lockedClass}`}
              id="account-section"
            >
              <div className="register-box">
                <form
                  className="dashboard-form"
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
              className={`order-summary-box ${lockedClass}`}
              id="summary-section"
            >
              <h3 className="summary-title">Order Summary</h3>

              <div className="plan-controls">
                {selectedDomain && (
                  <div className="summary-item d-flex justify-content-between align-items-center">
                    <span className="text-muted" style={{ fontSize: "0.9rem" }}>
                      {selectedDomain}
                    </span>
                    <i
                      className="fa fa-times cross"
                      title="Remove Domain"
                      onClick={handleRemoveDomain}
                    >
                      x
                    </i>
                  </div>
                )}

                <div className="summary-item-header">
                  <span className="item-name">{planName}</span>
                  <span className="item-price">
                    {`${quantity} Mailbox${quantity > 1 ? "es" : ""}`}
                  </span>
                </div>

                <div className="summary-item">
                  <span className="item-description">
                    <span className="color-000000">{duration}</span>
                  </span>
                  <span className="item-price-value">
                    {formatMoney(subtotal)}
                  </span>
                </div>

                <div className="summary-item">
                  <div>
                    <span className="item-description">Taxes (GST 18%)</span>{" "}
                    <div className="tooltip-box">
                      <RiQuestionLine />
                      <span className="tooltip-text">
                        Goods and Services Tax (GST) calculated at 18% of
                        subtotal.
                      </span>
                    </div>
                  </div>
                  <span className="item-price-value">
                    {tax != null ? formatMoney(tax) : "Calculated at payment"}
                  </span>
                </div>

                <div
                  className="subtotal-section pt-0"
                  style={{
                    border: "none",
                    marginTop: "10px",
                    padding: "20px 0",
                  }}
                >
                  <span
                    className="subtotal-label"
                    style={{ fontWeight: 700, fontSize: "1.2rem" }}
                  >
                    Total
                  </span>
                  <span
                    className="subtotal-amount"
                    style={{ fontWeight: 700, fontSize: "1.2rem" }}
                  >
                    {formatMoney(total)}
                  </span>
                </div>

                <div className="input-group coupon-code">
                  <input
                    type="text"
                    className="form-control"
                    id="promo_code_input"
                    placeholder="Have a coupon code?"
                    aria-label="Coupon code"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  />
                  <button
                    className="apply-btn"
                    id="apply-promo-btn"
                    type="button"
                  >
                    Apply
                  </button>
                </div>

                <button
                  type="submit"
                  form="checkout-form"
                  className="checkout-btn"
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

                <div className="guarantee-badge">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M12 1L3 6V12C3 18.6 12 24 12 24S21 18.6 21 12V6L12 1Z"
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

export default Checkout;
