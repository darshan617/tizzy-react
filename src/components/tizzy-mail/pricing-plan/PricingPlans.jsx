"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { FaCheckCircle } from "react-icons/fa";
import styles from "@/components/tizzy-mail/pricing-plan/PricingPlans.module.css";
import { useRouter } from "next/router";
import { useDispatch } from "react-redux";
import { useProvidersMutation } from "@/redux/apis/providersApi";
import { useProviderPlanMutation } from "@/redux/apis/providerPlansApi";
import { useBuyNowMutation } from "@/redux/apis/buyNowApi";
import { setBuyNowPlan } from "@/redux/slices/userSlice";
import { useToast } from "@/custom-hooks/toast/ToastProvider";

const asList = (value) => (Array.isArray(value) ? value : []);

const normalizeFeatures = (features) => {
  if (Array.isArray(features)) return features;
  if (typeof features === "string") {
    return features
      .split(/\n|,/)
      .map((f) => f.trim())
      .filter(Boolean);
  }
  return [];
};

const PricingPlans = () => {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [providers, { data: providersData }] = useProvidersMutation();
  const [providerPlan, { data, isLoading, isSuccess, error }] =
    useProviderPlanMutation();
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
    if (pathname === "/tizzy-mail") providers();
  }, [pathname, providers]);

  useEffect(() => {
    if (pathname !== "/tizzy-mail") return;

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
  }, [pathname, providersData, providerPlan]);

  const apiPlans = asList(data?.data?.plans);

  const billingLabel = (cycle) => {
    const value = String(cycle || "").toLowerCase();
    if (value.includes("year")) return "User/Year";
    if (value.includes("month")) return "User/Month";
    return cycle || "User/Year";
  };

  return (
    <section className="workspace-plan-section pt-100 pb-100" id="pricing">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-xl-7 col-lg-9 col-md-12 col-12">
            <div className="workspace-plan-title text-center">
              <h2
                className="div-sub-title aos-init aos-animate"
                data-aos="fade-up"
                data-aos-easing="linear"
                data-aos-duration="800"
              >
                Tizzy® Mail INDIA <br /> Cloud Business Email Hosting Plans on
                Amazon AWS
              </h2>
              <p
                data-aos="fade-up"
                data-aos-easing="linear"
                data-aos-duration="1000"
                className="aos-init aos-animate"
              >
                AI &amp; Machine Learning–based Email Security with Tizzy Mail
                Enterprise &amp; Corporate Plans.
              </p>
            </div>
          </div>
        </div>

        <div className="row">
          {isLoading && <p className="text-center">Loading plans...</p>}

          {error && (
            <p className="text-center">
              {error?.data?.message || "Unable to load plans."}
            </p>
          )}

          {!isLoading && !error && isSuccess && apiPlans.length === 0 && (
            <p className="text-center">No plans available.</p>
          )}

          {apiPlans.map((plan, index) => {
            const title = plan.name;
            const label = plan.storage;
            const price = plan.formatted_price || `₹${plan.price}`;
            const features = normalizeFeatures(plan.features);

            return (
              <div
                key={plan.id ?? index}
                className="col-xl-4 col-lg-4 col-md-6 col-sm-12 col-12"
                data-aos="fade-up"
                data-aos-easing="linear"
                data-aos-duration={600 + index * 200}
              >
                <div className="plan-box workspace-plan-box">
                  <div className="best-value">
                    <h3 className="div-text mb-0 weight-Bold">{title}</h3>
                  </div>
                  <div className="plans-details">
                    {label && (
                      <h4 className="small-text mb-0 weight-SemiBold most-popular">
                        {label}
                      </h4>
                    )}
                    <div className="plans-details-text">
                      <h5 className="div-title mb-0 weight-SemiBold">
                        {price}
                      </h5>
                      <span className="extra-small-text d-block mb-0">
                        {billingLabel(plan.billing_cycle)}
                      </span>
                      <span className="extra-small-text d-block mb-0">
                        GST 18% Additional
                      </span>
                    </div>
                    <div className="plans-details-text microsoft-360-buy-btn">
                      {plan.enquiry ? (
                        <button
                          type="button"
                          className="buy-now"
                          data-bs-toggle="modal"
                          data-bs-target="#exampleModal"
                        >
                          Inquiry Now
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="buy-now"
                          disabled={loadingPlanId === plan.id}
                          onClick={() => handleBuyNow(plan.id)}
                        >
                          {loadingPlanId === plan.id
                            ? "Loading..."
                            : "Buy Now"}
                        </button>
                      )}
                    </div>
                    <div className="qty-wrapper-bg features">
                      <h6 className="p-content mb-0 weight-SemiBold">
                        Top Features
                      </h6>
                    </div>
                    <div className="more-details-box">
                      <ul className="plans-details-list">
                        {features.map((feature, i) => (
                          <li key={i}>
                            <FaCheckCircle
                              size={16}
                              className={`${styles.CheckIcon} me-2`}
                            />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <div className="plans-details-text-bottom">
                        <Link
                          href="#"
                          className="more-details p-content"
                          style={{ display: "none" }}
                        >
                          See All Features
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default PricingPlans;
