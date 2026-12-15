"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useDispatch } from "react-redux";
import styles from "@/components/home/hosting-plans/HostingPlans.module.css";
import { useProvidersMutation } from "@/redux/apis/providersApi";
import { useProviderPlanMutation } from "@/redux/apis/providerPlansApi";
import { useBuyNowMutation } from "@/redux/apis/buyNowApi";
import { setBuyNowPlan } from "@/redux/slices/userSlice";
import { useToast } from "@/custom-hooks/toast/ToastProvider";

const asList = (value) => (Array.isArray(value) ? value : []);

const HostingPlans = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [providers, { data: providersData }] = useProvidersMutation();
  const [providerPlan, { data, isLoading, error }] = useProviderPlanMutation();
  const [buyNow] = useBuyNowMutation();
  const [loadingPlanId, setLoadingPlanId] = useState(null);

  const handleBuyNow = async (planId) => {
    if (!planId) {
      showToast("Plan not found.", "error");
      return;
    }
    setLoadingPlanId(planId);
    try {
      const res = await buyNow({ plan_id: planId }).unwrap();
      if (!res?.success || !res?.data) {
        showToast(res?.message || "Unable to load plan.", "error");
        return;
      }
      dispatch(setBuyNowPlan(res.data));
      router.push("/my-cart");
    } catch (err) {
      showToast(
        err?.data?.message || "Unable to start buy now. Please try again.",
        "error",
      );
    } finally {
      setLoadingPlanId(null);
    }
  };

  useEffect(() => {
    providers();
  }, [providers]);

  useEffect(() => {
    const provider = asList(providersData?.data).find(
      (item) =>
        item?.slug === "tizzy" ||
        String(item?.name || "")
          .toLowerCase()
          .includes("tizzy"),
    );
    if (!provider?.id) return;

    providerPlan({
      body: { provider_id: provider.id, variant_id: 0 },
    });
  }, [providersData, providerPlan]);

  const apiPlans = asList(data?.data?.plans).slice(0, 3);

  return (
    <section
      className={`${styles.HostingPlansSection} position-relative pt-100 pb-100`}
    >
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <div
              className={`${styles.PlansTitle} text-center`}
              data-aos="fade-up"
              data-aos-duration="600"
            >
              <h2 className="title">Tizzy Cloud Email Plans</h2>
            </div>
          </div>
        </div>

        <div className="row justify-content-center mt-40">
          <div className="col-xxl-10 col-xl-10 col-lg-12 col-md-12">
            <div className="row g-4">
              {isLoading && (
                <p className="text-center w-100">Loading plans...</p>
              )}

              {error && (
                <p className="text-center w-100">
                  {error?.data?.message || "Unable to load plans."}
                </p>
              )}

              {apiPlans.map((plan) => {
                const price =
                  plan.formatted_price ||
                  (plan.price != null ? `₹ ${plan.price}` : "");
                const renew =
                  plan.formatted_market_price ||
                  plan.formatted_actual_price ||
                  price;
                const busy = loadingPlanId === plan.id;

                return (
                  <div
                    key={plan.id}
                    className="col-xl-4 col-lg-4 col-md-6 col-12"
                    data-aos="fade-up"
                    data-aos-duration="800"
                  >
                    <div className={`${styles.PlanBox}`}>
                      <div className="best-value">
                        <h3 className="small-text mb-0 weight-Regular">
                          {plan.name}
                        </h3>
                      </div>

                      <div className={`${styles.PlansDetails}`}>
                        <div className={`${styles.PlansDetailsText}`}>
                          <h4 className="div-text mb-0 weight-Regular">
                            {plan.name}
                          </h4>

                          <h5 className="div-sub-title mb-0 weight-SemiBold">
                            {plan.storage
                              ? `${plan.storage} Storage`
                              : ""}
                          </h5>

                          <h6 className="div-title mb-0 weight-SemiBold color-1e58b4">
                            {price}
                          </h6>

                          <span className="extra-small-text d-block">
                            /Per user /Per Year
                          </span>

                          <button
                            type="button"
                            className={`${styles.BuyNow}`}
                            disabled={busy}
                            onClick={() => handleBuyNow(plan.id)}
                          >
                            {busy ? "Loading..." : "Buy Now"}
                          </button>
                        </div>

                        <div className="gst-bg">
                          <div className="small-text renews">
                            Renews at{" "}
                            <span className="div-text">{renew}</span>
                          </div>
                        </div>

                        <div
                          className={`${styles.PlansDetailsText} ${styles.PlansDetailsTextBottom}`}
                        >
                          <h4 className="small-text">GST 18% Additional</h4>

                          <Link href="/tizzy-mail" className="tp-btn-black">
                            <span className="tp-btn-black-filter d-inline-flex align-items-center">
                              <span className="tp-btn-black-text">Details</span>
                              <span className="tp-btn-black-circle">
                                <svg width="10" height="10" viewBox="0 0 10 10">
                                  <path
                                    d="M1 9L9 1M9 1H1M9 1V9"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </span>
                            </span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="col-12 mt-80 d-flex justify-content-center">
            <Link
              href="/tizzy-mail"
              className="tp-btn-black btn-red-bg"
              data-aos="zoom-in"
              data-aos-duration="800"
            >
              <span className="tp-btn-black-filter d-inline-flex align-items-center">
                <span className="tp-btn-black-text">View All Plans</span>
                <span className="tp-btn-black-circle">
                  <svg width="10" height="10" viewBox="0 0 10 10">
                    <path
                      d="M1 9L9 1M9 1H1M9 1V9"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HostingPlans;
