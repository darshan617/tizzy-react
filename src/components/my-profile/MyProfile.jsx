"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Cookies from "js-cookie";
import { useRouter } from "next/router";
import { useDispatch } from "react-redux";
import { FaRegUser } from "react-icons/fa";
import { BsBoxSeam } from "react-icons/bs";
import { IoPowerOutline } from "react-icons/io5";
import { FiEdit2 } from "react-icons/fi";
import { useLogoutMutation } from "@/redux/apis/loginApi";
import { useProfileEditMutation } from "@/redux/apis/profileApi";
import { setUserData } from "@/redux/slices/userSlice";
import { useToast } from "@/custom-hooks/toast/ToastProvider";
import styles from "./MyProfile.module.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^\d{10}$/;

const MyProfile = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
  const [profileEdit, { isLoading: isSaving }] = useProfileEditMutation();

  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", mobile: "" });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const cookie = Cookies.get("userData");
    if (!cookie) {
      router.replace("/auth/login");
      return;
    }

    try {
      const parsed = JSON.parse(cookie);
      setUser(parsed);
      setForm({
        name: parsed?.name || "",
        email: parsed?.email || "",
        mobile: parsed?.mobile || "",
      });
      dispatch(setUserData(parsed));
    } catch {
      router.replace("/auth/login");
    }
  }, [dispatch, router]);

  const userName = user?.name || "User";
  const userInitial = userName.charAt(0).toUpperCase();

  const handleLogout = async () => {
    if (isLoggingOut) return;

    try {
      await logout().unwrap();
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      Cookies.remove("userData");
      Cookies.remove("token");
      Cookies.remove("token_type");
      dispatch(setUserData({}));
      router.replace("/auth/login");
    }
  };

  const startEditing = () => {
    setForm({
      name: user?.name || "",
      email: user?.email || "",
      mobile: user?.mobile || "",
    });
    setErrors({});
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setForm({
      name: user?.name || "",
      email: user?.email || "",
      mobile: user?.mobile || "",
    });
    setErrors({});
    setIsEditing(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = "Full name is required.";
    if (!EMAIL_REGEX.test(form.email.trim()))
      next.email = "Enter a valid email address.";
    if (form.mobile.trim() && !MOBILE_REGEX.test(form.mobile.trim()))
      next.mobile = "Enter a valid 10-digit mobile number.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const persistProfile = (profile) => {
    Cookies.set("userData", JSON.stringify(profile), {
      expires: 7,
      path: "/",
    });
    dispatch(setUserData(profile));
    setUser(profile);
  };

  const handleSave = async () => {
    if (!validate() || isSaving) return;

    const body = {
      name: form.name.trim(),
      email: form.email.trim(),
      mobile: form.mobile.trim(),
    };

    try {
      const res = await profileEdit(body).unwrap();
      console.log(res);

      if (res?.success === true) {
        const updated = {
          ...user,
          ...(res?.data && typeof res.data === "object" ? res.data : {}),
          name: res?.data?.name ?? body.name,
          email: res?.data?.email ?? body.email,
          mobile: res?.data?.mobile ?? body.mobile,
        };

        persistProfile(updated);
        setIsEditing(false);
        showToast(res?.message || "Profile updated successfully.", "success");
      } else {
        showToast(res?.message || "Unable to update profile.", "error");
      }
    } catch (error) {
      console.log(error);

      showToast(
        error?.data?.message || "Unable to update profile. Please try again.",
        "error",
      );
    }
  };

  if (!user) {
    return (
      <section className={styles.page}>
        <div className="container container-1760">
          <div className={styles.emptyState}>Loading profile...</div>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.page}>
      <div className="container container-1760">
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>My Profile</span>
        </nav>

        <div className={styles.layout}>
          <aside className={styles.sidebar}>
            <div className={styles.sidebarHeader}>
              <div className={styles.avatar}>{userInitial}</div>
              <div>
                <p className={styles.sidebarLabel}>Name</p>
                <p className={styles.sidebarName}>{userName}</p>
              </div>
            </div>

            <nav className={styles.sidebarNav}>
              <Link
                href="/my-profile"
                className={`${styles.navItem} ${styles.navItemActive}`}
              >
                <FaRegUser size={18} />
                <span>My Profile</span>
              </Link>

              <Link href="/my-orders" className={styles.navItem}>
                <BsBoxSeam size={18} />
                <span>My Orders</span>
              </Link>

              <button
                type="button"
                className={`${styles.navItem} ${styles.navItemLogout}`}
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                <IoPowerOutline size={18} />
                <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
              </button>
            </nav>
          </aside>

          <div className={styles.main}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h1 className={styles.cardTitle}>My Profile</h1>

                {isEditing ? (
                  <div className={styles.editActions}>
                    <button
                      type="button"
                      className={styles.cancelBtn}
                      onClick={cancelEditing}
                      disabled={isSaving}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className={styles.saveBtn}
                      onClick={handleSave}
                      disabled={isSaving}
                    >
                      {isSaving ? "Saving..." : "Save"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className={styles.editBtn}
                    onClick={startEditing}
                  >
                    <FiEdit2 size={15} />
                    Edit Profile
                  </button>
                )}
              </div>

              <div className={styles.field}>
                <label className={styles.fieldLabel} htmlFor="profile-name">
                  Full Name
                  <span className={styles.required}>*</span>
                </label>
                {isEditing ? (
                  <>
                    <input
                      id="profile-name"
                      name="name"
                      className={styles.fieldInput}
                      value={form.name}
                      onChange={handleChange}
                      autoComplete="name"
                      disabled={isSaving}
                    />
                    {errors.name && (
                      <p className={styles.fieldError}>{errors.name}</p>
                    )}
                  </>
                ) : (
                  <p className={styles.fieldValue}>{user.name || "—"}</p>
                )}
              </div>

              <div className={styles.field}>
                <label className={styles.fieldLabel} htmlFor="profile-email">
                  Email ID
                  <span className={styles.required}>*</span>
                </label>
                {isEditing ? (
                  <>
                    <input
                      id="profile-email"
                      name="email"
                      type="email"
                      className={styles.fieldInput}
                      value={form.email}
                      onChange={handleChange}
                      autoComplete="email"
                      disabled={isSaving}
                    />
                    {errors.email && (
                      <p className={styles.fieldError}>{errors.email}</p>
                    )}
                  </>
                ) : (
                  <p className={styles.fieldValue}>{user.email || "—"}</p>
                )}
              </div>

              <div className={styles.field}>
                <label className={styles.fieldLabel} htmlFor="profile-mobile">
                  Mobile Number
                </label>
                {isEditing ? (
                  <>
                    <input
                      id="profile-mobile"
                      name="mobile"
                      className={styles.fieldInput}
                      value={form.mobile}
                      onChange={handleChange}
                      inputMode="numeric"
                      maxLength={10}
                      autoComplete="tel"
                      disabled={isSaving}
                    />
                    {errors.mobile && (
                      <p className={styles.fieldError}>{errors.mobile}</p>
                    )}
                  </>
                ) : (
                  <p className={styles.fieldValue}>{user.mobile || "—"}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MyProfile;
