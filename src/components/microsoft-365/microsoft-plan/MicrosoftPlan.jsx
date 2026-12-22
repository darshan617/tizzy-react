import Image from "next/image";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { FaCheckCircle } from "react-icons/fa";
import styles from "@/components/microsoft-365/microsoft-plan/MicrosoftPlan.module.css";
import { useProvidersMutation } from "@/redux/apis/providersApi";
import { useProviderVarientsMutation } from "@/redux/apis/providervarientsApi";

import MicrosoftExchange from "@/assets/icon/Microsoft_Exchange.png";
import OneDrive from "@/assets/icon/OneDrive.png";
import MicrosoftOfficeSharePoint from "@/assets/icon/Microsoft_Office_SharePoint.png";
import MicrosoftTeams from "@/assets/icon/Microsoft_Teams.png";
import MicrosoftOfficePowerPoint from "@/assets/icon/Microsoft_Office_PowerPoint.png";
import MicrosoftOutlook from "@/assets/icon/Microsoft_Outlook.png";
import MicrosoftLoop from "@/assets/icon/Microsoft_Loop.png";
import MicrosoftOfficeOneNote from "@/assets/icon/Microsoft_Office_OneNote.png";
import MicrosoftOfficeWord from "@/assets/icon/Microsoft_Office_Word.png";
import MicrosoftForms from "@/assets/icon/Microsoft_Forms.png";
import WindowsDefender from "@/assets/icon/Windows_Defender.png";
import MicrosoftExcel from "@/assets/icon/Excel.svg";
import Clipchamp from "@/assets/icon/Clipchamp.svg";
import appsEditor from "@/assets/icon/apps-editor.png";
import MicrosoftEntraID from "@/assets/icon/Microsoft-Entra-ID.svg";
import Windows11 from "@/assets/icon/windows_11.png";
import IntuneIcon from "@/assets/icon/intune_icon.png";
import Purview from "@/assets/icon/purview.png";
import Copilot from "@/assets/icon/copilot.svg";
import { useProviderPlanMutation } from "@/redux/apis/providerPlansApi";
import { useRouter } from "next/router";
import { useDispatch } from "react-redux";
import { useBuyNowMutation } from "@/redux/apis/buyNowApi";
import { setBuyNowPlan } from "@/redux/slices/userSlice";
import { useToast } from "@/custom-hooks/toast/ToastProvider";
const APP_ICONS = {
  // word: { src: MicrosoftOfficeWord, label: "Microsoft Word" },
  // excel: { src: MicrosoftExcel, label: "Microsoft Excel" },
  // powerpoint: { src: MicrosoftOfficePowerPoint, label: "Microsoft PowerPoint" },
  // onenote: { src: MicrosoftOfficeOneNote, label: "Microsoft OneNote" },
  // outlook: { src: MicrosoftOutlook, label: "Microsoft Outlook" },
  exchange: { src: MicrosoftExchange, label: "Microsoft Exchange" },
  onedrive: { src: OneDrive, label: "OneDrive" },
  sharepoint: { src: MicrosoftOfficeSharePoint, label: "Microsoft SharePoint" },
  teams: { src: MicrosoftTeams, label: "Microsoft Teams" },
  loop: { src: MicrosoftLoop, label: "Microsoft Loop" },
  forms: { src: MicrosoftForms, label: "Microsoft Forms" },
  clipchamp: { src: Clipchamp, label: "Clipchamp" },
  appseditor: { src: appsEditor, label: "Apps Editor" },
  entraid: { src: MicrosoftEntraID, label: "Microsoft Entra ID" },
  windows11: { src: Windows11, label: "Windows 11" },
  intune: { src: IntuneIcon, label: "Intune" },
  defender: { src: WindowsDefender, label: "Windows Defender" },
  // purview: { src: Purview, label: "Purview" },
  copilot: { src: Copilot, label: "Copilot" },
};

// every imported icon, shown in the strip at the top
const ALL_APPS = Object.entries(APP_ICONS).map(([key, icon]) => ({
  key,
  ...icon,
}));

const ICON_ALIASES = {
  intuneicon: "intune",
  windowsdefender: "defender",
  microsoftdefender: "defender",
  entra: "entraid",
  microsoftentraid: "entraid",
  windows: "windows11",
  microsoft365copilot: "copilot",
};

const normalizeKey = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/microsoft|office/g, "")
    .replace(/[^a-z0-9]/g, "");

const resolveIcon = (app) => {
  const raw = typeof app === "string" ? app : app?.name || app?.title || "";
  const normalized = normalizeKey(raw);
  const key = ICON_ALIASES[normalized] || normalized;

  if (APP_ICONS[key]) return { key, ...APP_ICONS[key] };

  // fall back to the image uploaded in the admin panel
  return app?.image
    ? { key: app.id ?? raw, src: app.image, label: raw, remote: true }
    : null;
};

const VISIBLE_HIGHLIGHTS = 5;

const asList = (value) => (Array.isArray(value) ? value : []);

const formatPrice = (value) => {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "number" || /^\d+(\.\d+)?$/.test(String(value))) {
    return `₹ ${new Intl.NumberFormat("en-IN").format(Number(value))}`;
  }
  return String(value);
};

const normalizeHighlights = (raw) =>
  asList(raw)
    .map((item, i) => {
      if (typeof item === "string") return { text: item };
      const text = item?.text || item?.name || item?.title || item?.description;
      return text ? { text } : null;
    })
    .filter(Boolean)
    .map((item, i) => ({ ...item, hidden: i >= VISIBLE_HIGHLIGHTS }));

const normalizeApps = (raw) => {
  const seen = new Set();
  return asList(raw)
    .map(resolveIcon)
    .filter((icon) => {
      if (!icon || seen.has(icon.key)) return false;
      seen.add(icon.key);
      return true;
    });
};

const normalizePlan = (item, index) => ({
  id: item?.id ?? item?.plan_id ?? index,
  name: item?.name || item?.title || item?.plan_name || "",
  badge: item?.badge || item?.offer || "",
  tagline: item?.tagline || item?.short_description || item?.description || "",
  price: formatPrice(item?.price ?? item?.amount ?? item?.selling_price),
  priceUnit:
    item?.price_unit || item?.priceUnit || item?.billing_cycle || "User / Year",
  highlights: normalizeHighlights(
    item?.highlights || item?.features || item?.plan_highlights,
  ),
  apps: normalizeApps(item?.popular_apps),
  hideSeeAllFeatures: Boolean(item?.hide_see_all_features),
  showContactSales: Boolean(
    item?.enquiry || !(item?.price ?? item?.amount ?? item?.selling_price),
  ),
});

const extractPlans = (response) => {
  const candidates = [
    response,
    response?.data,
    response?.data?.plans,
    response?.data?.data,
    response?.plans,
  ];
  const found = candidates.find(Array.isArray) || [];
  return found.map(normalizePlan).filter((plan) => plan.name);
};

const byId = (a, b) => a.id - b.id;

const colClassFor = (count) =>
  count >= 4
    ? "col-xl-3 col-lg-3 col-md-6 col-sm-12 col-12"
    : "col-xl-4 col-lg-4 col-md-6 col-sm-12 col-12";

const Highlights = ({ highlights, expanded }) => (
  <ul className="plans-details-list">
    {highlights.map((h, i) => (
      <li key={i} className={h.hidden && !expanded ? "hidden" : undefined}>
        <FaCheckCircle className={styles.checkCircle} />
        {h.text}
      </li>
    ))}
  </ul>
);

const PlanCard = ({ plan, colClass }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [buyNow, { isLoading: isBuying }] = useBuyNowMutation();
  const [expanded, setExpanded] = useState(false);
  const hasMoreFeatures = plan.highlights.some((h) => h.hidden);

  const handleBuyNow = async () => {
    if (!plan?.id) {
      showToast("Plan not found.", "error");
      return;
    }
    try {
      const res = await buyNow({ plan_id: plan.id }).unwrap();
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
    }
  };

  return (
    <div
      className={`${colClass} aos-init aos-animate`}
      data-aos="fade-up"
      data-aos-easing="linear"
      data-aos-duration="800"
    >
      <div className="plan-box workspace-plan-box d-flex flex-column justify-content-between">
        <div>
          <div className="best-value">
            <h3 className="div-text mb-0 weight-Regular">{plan.name}</h3>
          </div>
          <div className="plans-details">
            {plan.badge && (
              <h4 className="small-text mb-0 weight-SemiBold most-popular most-popular-offer">
                {plan.badge}
              </h4>
            )}
            <div className="plans-details-text">
              <div
                className="gst-bg"
                style={{ padding: 0, background: "transparent" }}
              >
                <p className="small-text renews">{plan.tagline}</p>
              </div>
              <h3 className="div-title mb-0 weight-SemiBold">{plan.price}</h3>
              <span className="extra-small-text d-block mb-0">
                {plan.priceUnit}
              </span>
            </div>
            <div className="gst-bg">
              <p className="small-text renews">
                (Annual subscription–auto renews) <br /> GST extra as applicable
              </p>
            </div>

            <div>
              <div className="qty-wrapper-bg features">
                <h4 className="p-content mb-0 weight-SemiBold">
                  Plan highlights:
                </h4>
              </div>
              <div className="more-details-box">
                <Highlights highlights={plan.highlights} expanded={expanded} />
                {hasMoreFeatures && !plan.hideSeeAllFeatures && (
                  <div className="features-bottom">
                    <button
                      type="button"
                      className="more-details p-content"
                      style={{
                        background: "none",
                        border: 0,
                        padding: 0,
                      }}
                      aria-expanded={expanded}
                      onClick={() => setExpanded((prev) => !prev)}
                    >
                      {expanded ? "Show Less" : "See All Features"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        <div>
          {plan.apps.length > 0 && (
            <ul className="plans-apps-list">
              <li className="p-content mb-0 weight-SemiBold w-100">
                Popular apps and services included:
              </li>
              {plan.apps.map((app) => (
                <li key={app.key}>
                  <Image
                    src={app.src}
                    alt={app.label}
                    width={1000}
                    height={1000}
                    unoptimized={app.remote}
                  />
                </li>
              ))}
            </ul>
          )}
          <div className="plans-details-text plans-details-text-bottom">
            {plan.showContactSales ? (
              <button
                type="button"
                className="buy-now"
                data-bs-toggle="modal"
                data-bs-target="#exampleModal"
              >
                Buy Now
              </button>
            ) : (
              <button
                type="button"
                className="buy-now"
                disabled={isBuying}
                onClick={handleBuyNow}
              >
                {isBuying ? "Loading..." : "Buy Now"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const PlanGrid = ({ entry }) => {
  if (!entry || entry.status === "loading") {
    return <p className="text-center py-5">Loading plans…</p>;
  }
  if (entry.status === "error") {
    return (
      <p className="text-center py-5">
        {entry.message || "Unable to load plans."}
      </p>
    );
  }
  if (!entry.plans.length) {
    return (
      <p className="text-center py-5">No plans available in this category.</p>
    );
  }
  const colClass = colClassFor(entry.plans.length);
  return (
    <div className="row gx-4">
      {entry.plans.map((plan) => (
        <PlanCard plan={plan} colClass={colClass} key={plan.id} />
      ))}
    </div>
  );
};

const TabButton = ({ id, label, active, onClick, controls }) => (
  <button
    type="button"
    className={`nav-link${active ? " active" : ""}`}
    id={`${id}-tab`}
    role="tab"
    aria-controls={controls}
    aria-selected={active}
    onClick={onClick}
  >
    {label}
  </button>
);

const TabPane = ({ id, active, children }) => (
  <div
    className={`tab-pane fade${active ? " show active" : ""}`}
    id={id}
    role="tabpanel"
    aria-labelledby={`${id}-tab`}
  >
    {children}
  </div>
);

const MicrosoftPlan = () => {
  const [activeId, setActiveId] = useState(null);
  const [activeChildId, setActiveChildId] = useState({});
  const [plansByVariant, setPlansByVariant] = useState({});
  const requestedRef = useRef(new Set());

  const [providers, { data: providersData }] = useProvidersMutation();
  const [providerVarients, { data: variantsData, isLoading, error }] =
    useProviderVarientsMutation();
  const [fetchPlans] = useProviderPlanMutation();

  useEffect(() => {
    providers();
  }, [providers]);

  const microsoftProvider = useMemo(
    () =>
      asList(providersData?.data).find(
        (item) =>
          item?.slug === "microsoft-365" ||
          String(item?.name || "")
            .toLowerCase()
            .includes("microsoft"),
      ),
    [providersData],
  );

  useEffect(() => {
    if (!microsoftProvider?.id) return;
    if (microsoftProvider.has_variant === "yes") {
      providerVarients({
        body: { provider_id: microsoftProvider.id, search: "" },
      });
    }
  }, [microsoftProvider, providerVarients]);

  const providerId = variantsData?.data?.provider?.id ?? microsoftProvider?.id;
  const hasVariant = microsoftProvider?.has_variant === "yes";

  const variants = useMemo(
    () =>
      asList(variantsData?.data?.variants)
        .filter((v) => v.status === "active")
        .sort(byId)
        .map((v) => ({
          ...v,
          children: asList(v.children)
            .filter((c) => c.status === "active")
            .sort(byId),
        })),
    [variantsData],
  );
  useEffect(() => {
    if (variants.length && activeId === null) setActiveId(variants[0].id);
  }, [variants, activeId]);

  const leafIds = useMemo(
    () =>
      variants.flatMap((v) =>
        v.children.length ? v.children.map((c) => c.id) : [v.id],
      ),
    [variants],
  );

  useEffect(() => {
    if (!providerId) return;

    if (!hasVariant) {
      const key = "all";
      if (requestedRef.current.has(key)) return;
      requestedRef.current.add(key);
      setPlansByVariant((prev) => ({
        ...prev,
        [key]: { status: "loading", plans: [] },
      }));
      fetchPlans({ body: { provider_id: providerId, variant_id: null } })
        .unwrap()
        .then((response) => {
          setPlansByVariant((prev) => ({
            ...prev,
            [key]: { status: "done", plans: extractPlans(response) },
          }));
        })
        .catch((err) => {
          setPlansByVariant((prev) => ({
            ...prev,
            [key]: {
              status: "error",
              plans: [],
              message: err?.data?.message,
            },
          }));
        });
      return;
    }

    leafIds.forEach((variantId) => {
      if (requestedRef.current.has(variantId)) return;
      requestedRef.current.add(variantId);
      setPlansByVariant((prev) => ({
        ...prev,
        [variantId]: { status: "loading", plans: [] },
      }));

      fetchPlans({
        body: {
          provider_id: providerId,
          variant_id: variantId,
        },
      })
        .unwrap()
        .then((response) => {
          setPlansByVariant((prev) => ({
            ...prev,
            [variantId]: { status: "done", plans: extractPlans(response) },
          }));
        })
        .catch((err) => {
          setPlansByVariant((prev) => ({
            ...prev,
            [variantId]: {
              status: "error",
              plans: [],
              message: err?.data?.message,
            },
          }));
        });
    });
  }, [leafIds, fetchPlans, providerId, hasVariant]);

  const renderVariantPane = (variant) => {
    if (!variant.children.length) {
      return <PlanGrid entry={plansByVariant[variant.id]} />;
    }
    const selectedChild = activeChildId[variant.id] ?? variant.children[0].id;
    return (
      <div className="row gx-4">
        <nav className="with-without-teams d-flex flex-column align-items-lg-end align-items-center">
          <div className="nav nav-tabs mb-20" role="tablist">
            {variant.children.map((child) => (
              <TabButton
                key={child.id}
                id={`variant-${child.id}`}
                controls={`variant-${child.id}`}
                label={child.name}
                active={selectedChild === child.id}
                onClick={() =>
                  setActiveChildId((prev) => ({
                    ...prev,
                    [variant.id]: child.id,
                  }))
                }
              />
            ))}
          </div>
        </nav>
        <div className="tab-content monthly-yearly-tab">
          {variant.children.map((child) => (
            <TabPane
              key={child.id}
              id={`variant-${child.id}`}
              active={selectedChild === child.id}
            >
              <PlanGrid entry={plansByVariant[child.id]} />
            </TabPane>
          ))}
        </div>
      </div>
    );
  };

  const renderBody = () => {
    if (!hasVariant) {
      return <PlanGrid entry={plansByVariant.all} />;
    }
    if (isLoading) return <p className="text-center py-5">Loading plans…</p>;
    if (error) {
      return (
        <p className="text-center py-5">
          {error?.data?.message || "Unable to load plans."}
        </p>
      );
    }
    return (
      <div className="tab-content monthly-yearly-tab" id="nav-tabContent">
        {variants.map((variant) => (
          <TabPane
            key={variant.id}
            id={`variant-${variant.id}`}
            active={activeId === variant.id}
          >
            {renderVariantPane(variant)}
          </TabPane>
        ))}
      </div>
    );
  };

  return (
    <section className="workspace-plan-section pt-100 pb-100">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-xl-7 col-lg-9 col-md-12 col-12">
            <div
              className="workspace-plan-title text-center"
              id="pricing-microsoft"
            >
              <h2
                className="div-sub-title aos-init aos-animate"
                data-aos="fade-up"
                data-aos-easing="linear"
                data-aos-duration="800"
              >
                Find the Perfect Microsoft 365 Plan for Your Business
              </h2>
              <p
                data-aos="fade-up"
                data-aos-easing="linear"
                data-aos-duration="1200"
                className="aos-init aos-animate"
              >
                Flexible productivity, collaboration, and security tools
                designed for modern teams.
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
              data-aos-duration="1600"
            >
              {ALL_APPS.map((app) => (
                <div className="workspace-include-list" key={app.key}>
                  <Image
                    src={app.src}
                    alt={app.label}
                    width={1000}
                    height={1000}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="row justify-content-center">
          <div
            className="col-lg-12 col-md-12 aos-init aos-animate"
            data-aos="fade-up"
            data-aos-easing="linear"
            data-aos-duration="600"
          >
            {hasVariant && (
              <nav className="monthly-yearly-plan d-flex flex-column align-items-center">
                <div className="nav nav-tabs mb-20" id="nav-tab" role="tablist">
                  {variants.map((variant) => (
                    <TabButton
                      key={variant.id}
                      id={`variant-${variant.id}`}
                      controls={`variant-${variant.id}`}
                      label={variant.name}
                      active={activeId === variant.id}
                      onClick={() => setActiveId(variant.id)}
                    />
                  ))}
                </div>
              </nav>
            )}
            {renderBody()}
          </div>
        </div>
      </div>
    </section>
  );
};

export default MicrosoftPlan;
