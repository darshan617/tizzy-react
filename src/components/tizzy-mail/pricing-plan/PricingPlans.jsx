"use client";

import Link from "next/link";
import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { FaCheckCircle } from "react-icons/fa";
import styles from "@/components/tizzy-mail/pricing-plan/PricingPlans.module.css";
import { useProviderPlanMutation } from "@/redux/apis/providerPlansApi";

const PLAN_PAYLOAD = {};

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
  const [providerPlan, { data, isLoading, isSuccess, error }] =
    useProviderPlanMutation();

  useEffect(() => {
    if (pathname === "/tizzy-mail") {
      providerPlan({
        body: {
          provider_id: "",
          variant_id: "",
          partner_id: "",
        },
      });
    }
  }, [pathname, providerPlan]);

  useEffect(() => {
    if (isSuccess) console.log("Provider plans response:", data);
    if (error) console.error("Provider plans error:", error);
  }, [isSuccess, error, data]);

  const apiPlans = Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data)
      ? data
      : [];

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
            const title = plan.title || plan.name || plan.plan_name;
            const label = plan.label || plan.variant_name || plan.type;
            const price = plan.price ?? plan.amount;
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
                    <h4 className="small-text mb-0 weight-SemiBold most-popular">
                      {label}
                    </h4>
                    <div className="plans-details-text">
                      <h5 className="div-title mb-0 weight-SemiBold">
                        {price}
                      </h5>
                      <span className="extra-small-text d-block mb-0">
                        User/Month
                      </span>
                      <span className="extra-small-text d-block mb-0">
                        GST 18% Additional
                      </span>
                    </div>
                    <div className="plans-details-text microsoft-360-buy-btn">
                      <button
                        type="button"
                        className="buy-now"
                        data-bs-toggle="modal"
                        data-bs-target="#exampleModal"
                      >
                        Buy Now
                      </button>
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
