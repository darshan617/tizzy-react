"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Cookies from "js-cookie";
import { useRouter } from "next/router";
import { useDispatch } from "react-redux";
import { FaRegUser } from "react-icons/fa";
import { BsBoxSeam } from "react-icons/bs";
import { FiDownload } from "react-icons/fi";
import { IoPowerOutline } from "react-icons/io5";
import { useLogoutMutation } from "@/redux/apis/loginApi";
import { useGetMyOrdersQuery } from "@/redux/apis/myOrdersApi";
import { setUserData } from "@/redux/slices/userSlice";
import profileStyles from "@/components/my-profile/MyProfile.module.css";
import styles from "./MyOrders.module.css";

const PER_PAGE = 10;

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatCurrency = (value) => currencyFormatter.format(Number(value) || 0);

const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(String(value).replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value) => {
  const date = parseDate(value);
  if (!date) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  const date = parseDate(value);
  if (!date) return "—";
  const day = formatDate(value);
  const time = date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return `${day}, ${time}`;
};

const toTitleCase = (value) =>
  String(value || "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const STATUS_CLASS = {
  processing: "statusProcessing",
  pending: "statusPending",
  completed: "statusSuccess",
  success: "statusSuccess",
  active: "statusSuccess",
  paid: "statusSuccess",
  cancelled: "statusDanger",
  canceled: "statusDanger",
  failed: "statusDanger",
  refunded: "statusDanger",
};

const MyOrders = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();

  const [user, setUser] = useState(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const cookie = Cookies.get("userData");
    if (!cookie) {
      router.replace("/auth/login");
      return;
    }

    try {
      const parsed = JSON.parse(cookie);
      setUser(parsed);
      dispatch(setUserData(parsed));
    } catch {
      router.replace("/auth/login");
    }
  }, [dispatch, router]);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetMyOrdersQuery({ page, perPage: PER_PAGE }, { skip: !user });

  const orders = Array.isArray(data?.data) ? data.data : [];
  const pagination = data?.pagination || {};
  const currentPage = Number(pagination.current_page) || page;
  const lastPage = Number(pagination.last_page) || 1;
  const total = Number(pagination.total) || orders.length;

  const userName = user?.name || "User";
  const userInitial = userName.charAt(0).toUpperCase();

  const handleLogout = async () => {
    if (isLoggingOut) return;

    try {
      await logout().unwrap();
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      Cookies.remove("userData");
      Cookies.remove("token");
      Cookies.remove("token_type");
      dispatch(setUserData({}));
      router.replace("/auth/login");
    }
  };

  const goToPage = (nextPage) => {
    if (nextPage < 1 || nextPage > lastPage || nextPage === currentPage) return;
    setPage(nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const pageNumbers = Array.from({ length: lastPage }, (_, i) => i + 1);

  if (!user) {
    return (
      <section className={profileStyles.page}>
        <div className="container container-1760">
          <div className={profileStyles.emptyState}>Loading orders...</div>
        </div>
      </section>
    );
  }

  const renderOrders = () => {
    if (isLoading) {
      return (
        <div className={styles.skeletonList} aria-busy="true">
          {[1, 2].map((item) => (
            <div key={item} className={styles.skeletonCard} />
          ))}
        </div>
      );
    }

    if (isError) {
      return (
        <div className={styles.stateBox}>
          <p className={styles.stateTitle}>Unable to load your orders</p>
          <p className={styles.stateText}>
            {error?.data?.message || "Something went wrong. Please try again."}
          </p>
          <button type="button" className={styles.retryBtn} onClick={refetch}>
            Try again
          </button>
        </div>
      );
    }

    if (orders.length === 0) {
      return (
        <div className={styles.stateBox}>
          <BsBoxSeam size={36} className={styles.stateIcon} />
          <p className={styles.stateTitle}>No orders yet</p>
          <p className={styles.stateText}>
            When you purchase a plan, your orders will show up here.
          </p>
          <Link href="/" className={styles.retryBtn}>
            Browse plans
          </Link>
        </div>
      );
    }

    return (
      <div className={styles.orderList}>
        {orders.map((order) => {
          const statusKey = String(order.status || "").toLowerCase();
          const statusClass = styles[STATUS_CLASS[statusKey]] || "";
          const isCompleted = statusKey === "completed";
          const hasDiscount = Number(order.discount_amount) > 0;

          return (
            <article key={order.order_id} className={styles.orderCard}>
              <header className={styles.orderHeader}>
                <div className={styles.orderHeaderMain}>
                  <p className={styles.orderNo}>Order #{order.order_no}</p>
                  <p className={styles.orderDate}>
                    Ordered on {formatDateTime(order.ordered_at)}
                  </p>
                </div>
                <div className={styles.headerActions}>
                  {isCompleted && order.invoice_url && (
                    <a
                      href={order.invoice_url}
                      className={styles.invoiceBtn}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                    >
                      <FiDownload size={15} />
                      <span>Download Invoice</span>
                    </a>
                  )}
                  <span className={`${styles.statusBadge} ${statusClass}`}>
                    {toTitleCase(order.status) || "—"}
                  </span>
                </div>
              </header>

              <div className={styles.orderBody}>
                <div className={styles.planBlock}>
                  <div className={styles.planIcon}>
                    <BsBoxSeam size={22} />
                  </div>
                  <div>
                    <h2 className={styles.planName}>{order.plan_name || "—"}</h2>
                    <p className={styles.planMeta}>
                      {[order.storage, order.duration]
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                  </div>
                </div>

                <dl className={styles.detailGrid}>
                  <div className={styles.detailItem}>
                    <dt>Domain</dt>
                    <dd>{order.domain_name || "—"}</dd>
                  </div>
                  <div className={styles.detailItem}>
                    <dt>Quantity</dt>
                    <dd>{order.quantity ?? "—"}</dd>
                  </div>
                  <div className={styles.detailItem}>
                    <dt>Payment Method</dt>
                    <dd>{toTitleCase(order.payment_method) || "—"}</dd>
                  </div>
                  <div className={styles.detailItem}>
                    <dt>Start Date</dt>
                    <dd>{formatDate(order.start_date)}</dd>
                  </div>
                  <div className={styles.detailItem}>
                    <dt>End Date</dt>
                    <dd>{formatDate(order.end_date)}</dd>
                  </div>
                </dl>
              </div>

              <footer className={styles.priceBar}>
                <div className={styles.priceRow}>
                  <span>Subtotal</span>
                  <span>{formatCurrency(order.subtotal)}</span>
                </div>
                {hasDiscount && (
                  <div className={`${styles.priceRow} ${styles.discountRow}`}>
                    <span>Discount</span>
                    <span>- {formatCurrency(order.discount_amount)}</span>
                  </div>
                )}
                <div className={styles.priceRow}>
                  <span>GST</span>
                  <span>{formatCurrency(order.gst_amount)}</span>
                </div>
                <div className={`${styles.priceRow} ${styles.totalRow}`}>
                  <span>Total Amount</span>
                  <span>{formatCurrency(order.total_amount)}</span>
                </div>
              </footer>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <section className={profileStyles.page}>
      <div className="container container-1760">
        <nav className={profileStyles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span className={profileStyles.breadcrumbSeparator}>/</span>
          <span className={profileStyles.breadcrumbCurrent}>My Orders</span>
        </nav>

        <div className={profileStyles.layout}>
          <aside className={profileStyles.sidebar}>
            <div className={profileStyles.sidebarHeader}>
              <div className={profileStyles.avatar}>{userInitial}</div>
              <div>
                <p className={profileStyles.sidebarLabel}>Name</p>
                <p className={profileStyles.sidebarName}>{userName}</p>
              </div>
            </div>

            <nav className={profileStyles.sidebarNav}>
              <Link href="/my-profile" className={profileStyles.navItem}>
                <FaRegUser size={18} />
                <span>My Profile</span>
              </Link>

              <Link
                href="/my-orders"
                className={`${profileStyles.navItem} ${profileStyles.navItemActive}`}
              >
                <BsBoxSeam size={18} />
                <span>My Orders</span>
              </Link>

              <button
                type="button"
                className={`${profileStyles.navItem} ${profileStyles.navItemLogout}`}
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                <IoPowerOutline size={18} />
                <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
              </button>
            </nav>
          </aside>

          <div className={profileStyles.main}>
            <div className={styles.header}>
              <h1 className={styles.title}>My Orders</h1>
              {!isLoading && !isError && total > 0 && (
                <span className={styles.count}>
                  {total} {total === 1 ? "order" : "orders"}
                </span>
              )}
            </div>

            <div className={isFetching && !isLoading ? styles.fetching : ""}>
              {renderOrders()}
            </div>

            {!isError && lastPage > 1 && (
              <nav className={styles.pagination} aria-label="Orders pagination">
                <button
                  type="button"
                  className={styles.pageBtn}
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1 || isFetching}
                >
                  Previous
                </button>

                {pageNumbers.map((number) => (
                  <button
                    key={number}
                    type="button"
                    className={`${styles.pageBtn} ${
                      number === currentPage ? styles.pageBtnActive : ""
                    }`}
                    onClick={() => goToPage(number)}
                    disabled={isFetching}
                    aria-current={number === currentPage ? "page" : undefined}
                  >
                    {number}
                  </button>
                ))}

                <button
                  type="button"
                  className={styles.pageBtn}
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= lastPage || isFetching}
                >
                  Next
                </button>
              </nav>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default MyOrders;
