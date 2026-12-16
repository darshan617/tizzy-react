"use client";

import Image from "next/image";
import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import gmailIcon from "@/assets/images/Gmail.svg";
import driveIcon from "@/assets/images/Drive.svg";
import meetIcon from "@/assets/images/meet.svg";
import calendarIcon from "@/assets/images/Calendar.svg";
import chatIcon from "@/assets/images/chat.svg";
import geminiIcon from "@/assets/images/gemini.png";
import docsIcon from "@/assets/images/docs.svg";
import sheetsIcon from "@/assets/images/sheets.svg";
import slidesIcon from "@/assets/images/slides.svg";
import vidsIcon from "@/assets/images/vids.svg";
import keepIcon from "@/assets/images/keep.svg";
import sitesIcon from "@/assets/images/sites.svg";
import formsIcon from "@/assets/images/forms.svg";
import { FaCheckCircle } from "react-icons/fa";
import styles from "@/components/tizzy-mail/pricing-plan/PricingPlans.module.css";
import { useRouter } from "next/router";
import { useDispatch } from "react-redux";
import { useProvidersMutation } from "@/redux/apis/providersApi";
import { useProviderPlanMutation } from "@/redux/apis/providerPlansApi";
import { useBuyNowMutation } from "@/redux/apis/buyNowApi";
import { setBuyNowPlan } from "@/redux/slices/userSlice";
import { useToast } from "@/custom-hooks/toast/ToastProvider";

const WORKSPACE_ICONS = [
  { src: gmailIcon, alt: "Gmail" },
  { src: driveIcon, alt: "Drive" },
  { src: meetIcon, alt: "Meet" },
  { src: calendarIcon, alt: "Calendar" },
  { src: chatIcon, alt: "Chat" },
  { src: geminiIcon, alt: "Gemini" },
  { src: docsIcon, alt: "Docs" },
  { src: sheetsIcon, alt: "Sheets" },
  { src: slidesIcon, alt: "Slides" },
  { src: vidsIcon, alt: "Vids" },
  { src: keepIcon, alt: "Keep" },
  { src: sitesIcon, alt: "Sites" },
  { src: formsIcon, alt: "Forms" },
];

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

const billingLabel = (cycle) => {
  const value = String(cycle || "").toLowerCase();
  if (value.includes("year")) return "User / Year";
  if (value.includes("month")) return "User / Month";
  return cycle || "User / Year";
};

const colClassFor = (count) =>
  count >= 4
    ? "col-xl-3 col-lg-3 col-md-6 col-sm-12 col-12"
    : "col-xl-4 col-lg-4 col-md-6 col-sm-12 col-12";

const WorkspacePlan = () => {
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
    if (pathname === "/google-workspace") providers();
  }, [pathname, providers]);

  useEffect(() => {
    if (pathname !== "/google-workspace") return;

    const provider = asList(providersData?.data).find(
      (item) =>
        item?.slug === "google-workspace" ||
        String(item?.name || "")
          .toLowerCase()
          .includes("google"),
    );
    if (!provider?.id) return;

    // Google Workspace has_variant: "no"
    providerPlan({
      body: { provider_id: provider.id, variant_id: 0 },
    });
  }, [pathname, providersData, providerPlan]);

  const apiPlans = asList(data?.data?.plans);
  const colClass = colClassFor(apiPlans.length || 4);

  return (
    <section
      className="workspace-plan-section hosting-plans-section pt-100 pb-100"
      id="pricing"
    >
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
                Choose the Right Google Workspace Plan
              </h2>
              <p
                data-aos="fade-up"
                data-aos-easing="linear"
                data-aos-duration="1000"
                className="aos-init aos-animate"
              >
                Simple, secure and powerful tools to Support your business grow
              </p>
            </div>
          </div>
        </div>

        <div className="row justify-content-center mt-20 mb-50">
          <div className="col-xl-12 col-lg-12 col-md-12 col-12">
            <div
              className="workspace-include aos-init aos-animate"
              data-aos="fade-up"
              data-aos-easing="linear"
              data-aos-duration="1200"
            >
              {WORKSPACE_ICONS.map((icon) => (
                <div className="workspace-include-list" key={icon.alt}>
                  <Image src={icon.src} alt={icon.alt} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className="row gx-4 aos-init aos-animate"
          data-aos="fade-up"
          data-aos-easing="linear"
          data-aos-duration="1600"
        >
          {isLoading && <p className="text-center">Loading plans...</p>}

          {error && (
            <p className="text-center">
              {error?.data?.message || "Unable to load plans."}
            </p>
          )}

          {!isLoading && !error && isSuccess && apiPlans.length === 0 && (
            <p className="text-center">No plans available.</p>
          )}

          {apiPlans.map((plan) => {
            const title = plan.name;
            const tagline = plan.storage || plan.description || "";
            const price = plan.formatted_price || (plan.price ? `₹${plan.price}` : "");
            const features = normalizeFeatures(plan.features);
            const showContactSales = plan.enquiry || !plan.price;

            return (
              <div className={colClass} key={plan.id}>
                <div className="plan-box workspace-height d-flex flex-column justify-content-between">
                  <div>
                    <div className="best-value">
                      <h3 className="div-text mb-0 weight-Regular">{title}</h3>
                      {tagline && <p className="mb-0">{tagline}</p>}
                    </div>
                    <div className="plans-details">
                      <div className="plans-details-text">
                        {showContactSales ? (
                          <h3 className="div-sub-title mb-0 weight-SemiBold">
                            Contact sales for pricing
                          </h3>
                        ) : (
                          <>
                            <h4 className="div-title mb-0 weight-SemiBold">
                              {price}
                            </h4>
                            <span className="extra-small-text d-block mb-0">
                              {billingLabel(plan.billing_cycle)}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="gst-bg">
                        <p className="small-text renews">GST 18% Additional</p>
                      </div>
                      <ul className="plans-details-list">
                        {features.map((feature, i) => (
                          <li key={i}>
                            <FaCheckCircle className={styles.CheckIcon} />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="plans-details-text plans-details-text-bottom">
                    {plan.enquiry || showContactSales ? (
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
                        {loadingPlanId === plan.id ? "Loading..." : "Buy Now"}
                      </button>
                    )}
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

export default WorkspacePlan;
