"use client";
import React, { useEffect, useRef, useState } from "react";
import styles from "@/components/Layout/Navbar/Navbar.module.css";
import Link from "next/link";
import Image from "next/image";
import helplineImg from "@/assets/Navbar/helpline.png";
import mainLogo from "@/assets/Navbar/mainLogo.png";
import { FaRegUser } from "react-icons/fa";
import { BsCart, BsBoxSeam } from "react-icons/bs";
import { IoPowerOutline } from "react-icons/io5";
import Sidebar from "../sidebar/Sidebar";
import CustomDropdown from "@/components/custom-dropdown/CustomDropdown";
import ArrowButton from "@/components/arrow-button/ArrowButton";
import tizzyMailImg from "@/assets/Navbar/tizzyMail.png";
import microsoftImg from "@/assets/Navbar/microsoft.png";
import Google_WorkspaceImg from "@/assets/Navbar/Google_Workspace.png";
import logo from "@/assets/Navbar/logo.png";
import Cookies from "js-cookie";
import { useRouter } from "next/router";
import { usePathname } from "next/navigation";
import { useLogoutMutation } from "@/redux/apis/loginApi";
import { useSelector } from "react-redux";
import { selectUserData } from "@/redux/slices/userSlice";
import { useGetCartQuery } from "@/redux/apis/cartUpdateApi";

const MANAGED_SERVICE_OPTIONS = [
  { label: "Migration", link: "/migration" },
  { label: "Backup & Restore", link: "#" },
];

function Loader({ loading }) {
  return (
    <div id="loader" className={loading ? "" : "fade-out"}>
      <Image src={logo} alt="Tizzy Cloud Logo" className="logo" />
      <div className="progress-container">
        <div
          className="progress-bar"
          id="progress"
          style={{ width: "100%" }}
        ></div>
      </div>
      <p className="loading-text">Loading...</p>
    </div>
  );
}

const Navbar = () => {
  const [isDropdownOpen, setIsDropdownOpen] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isUserLoginIn, setIsUserLoginIn] = useState(false);
  const [userData, setUserData] = useState(null);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const profileDropdownRef = useRef(null);
  const navRef = useRef(null);
  const router = useRouter();
  const pathname = usePathname();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
  const reduxUserData = useSelector(selectUserData);
  const {
    data: cartResponse,
    isLoading,
    isError,
    error,
  } = useGetCartQuery(undefined, { refetchOnMountOrArgChange: true });

  useEffect(() => {
    try {
      const cookie = Cookies.get("userData");
      const parsed = cookie ? JSON.parse(cookie) : null;
      const source =
        reduxUserData && Object.keys(reduxUserData).length > 0
          ? reduxUserData
          : parsed;

      if (source && Object.keys(source).length > 0) {
        setIsUserLoginIn(true);
        setUserData(source);
      } else {
        setIsUserLoginIn(false);
        setUserData(null);
      }
    } catch {
      setIsUserLoginIn(false);
      setUserData(null);
    }
  }, [pathname, reduxUserData]);

  useEffect(() => {
    setLoading(false);
  }, [pathname]);

  useEffect(() => {
    if (!loading) return;

    const timer = setTimeout(() => setLoading(false), 3500);
    return () => clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(event.target)
      ) {
        setIsProfileDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (!navRef.current) return;
      navRef.current.classList.toggle(styles.fixedNav, window.scrollY > 45);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Show the loader only when going to a different page
  const handleLinkClick = (event) => {
    // Ignore clicks that open a new tab or window
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;

    if (event.currentTarget.getAttribute("href") !== pathname) {
      setLoading(true);
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;

    try {
      await logout().unwrap();
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      // Clear the client session even if the API call fails
      Cookies.remove("userData");
      Cookies.remove("cartSessionId");
      Cookies.remove("token");
      Cookies.remove("token_type");
      setIsUserLoginIn(false);
      setUserData(null);
      setIsProfileDropdownOpen(false);
      setIsSidebarOpen(false);
      router.push("/auth/login");
    }
  };

  const userName = userData?.name || "";
  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <>
      <Loader loading={loading} />

      <header className="main-header g_header">
        {/* Top Header */}
        <div className={styles.topHeader}>
          <div className="container container-1760">
            <div className="col-lg-12">
              <ul
                className={`${styles.topHeaderText} d-flex align-items-center`}
              >
                <li>
                  <Link href="/contact" onClick={handleLinkClick}>
                    Quick Assist
                  </Link>
                </li>
                <li>
                  <Link href="/partner" onClick={handleLinkClick}>
                    Partner with us
                  </Link>
                </li>
                <li>
                  <Link href="/contact" onClick={handleLinkClick}>
                    Sales Enquiry
                  </Link>
                </li>

                <li className={styles.helpline}>
                  <Link href="tel:+919925992599">
                    <Image
                      src={helplineImg}
                      alt="Helpline"
                      width={20}
                      height={20}
                    />{" "}
                    +91 9925 9925 99
                  </Link>
                </li>

                {/* Auth Section */}
                {isUserLoginIn ? (
                  <li
                    className={styles.profileDropdown}
                    ref={profileDropdownRef}
                  >
                    <button
                      type="button"
                      className={styles.profileTrigger}
                      onClick={() => setIsProfileDropdownOpen((prev) => !prev)}
                      aria-expanded={isProfileDropdownOpen}
                      aria-haspopup="true"
                    >
                      <div className={styles.profileAvatar}>{userInitial}</div>
                      <span
                        className={`${styles.profileNameTop} d-none d-md-inline`}
                      >
                        {userName}
                      </span>
                    </button>

                    {isProfileDropdownOpen && (
                      <div className={styles.profileMenu}>
                        <div className={styles.profileMenuHeader}>
                          <div className={styles.profileMenuAvatar}>
                            {userInitial}
                          </div>
                          <p className={styles.profileMenuName}>{userName}</p>
                        </div>

                        <div className={styles.profileMenuBody}>
                          <Link
                            href="/my-profile"
                            className={styles.profileMenuItem}
                            onClick={(event) => {
                              setIsProfileDropdownOpen(false);
                              handleLinkClick(event);
                            }}
                          >
                            <FaRegUser size={16} />
                            <span>My Profile</span>
                          </Link>
                          <Link
                            href="/my-orders"
                            className={styles.profileMenuItem}
                            onClick={(event) => {
                              setIsProfileDropdownOpen(false);
                              handleLinkClick(event);
                            }}
                          >
                            <BsBoxSeam size={16} />
                            <span>My Orders</span>
                          </Link>

                          <button
                            type="button"
                            className={styles.profileLogoutBtn}
                            onClick={handleLogout}
                            disabled={isLoggingOut}
                          >
                            <IoPowerOutline size={16} />
                            <span>
                              {isLoggingOut ? "Logging out..." : "Logout"}
                            </span>
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ) : (
                  <li className={styles.login}>
                    <FaRegUser
                      size={14}
                      color="var(--color-c0daf9)"
                      className="mx-1"
                    />
                    <Link href="/auth/login" onClick={handleLinkClick}>
                      Log In
                    </Link>
                    <span className="text-white px-1"> / </span>
                    <Link href="/auth/signup" onClick={handleLinkClick}>
                      Sign Up
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* Main Navbar */}
        <div className={styles.mainNav} ref={navRef}>
          <div className="mainContainer">
            <div className={styles.mainMenuWrapper}>
              <Link href="/" onClick={handleLinkClick}>
                <Image
                  src={mainLogo}
                  className={styles.mainLogo}
                  width={800}
                  height={800}
                  alt="logo"
                />
              </Link>
              <div className={styles.menuLinks}>
                <Link href="/tizzy-mail" onClick={handleLinkClick}>
                  Tizzy Mail
                </Link>
                <Link href="/microsoft-365" onClick={handleLinkClick}>
                  Microsoft 365
                </Link>
                <Link href="/google-workspace" onClick={handleLinkClick}>
                  Google Workspace
                </Link>
                <Link href="/migration" onClick={handleLinkClick}>
                  Migration
                </Link>
                {/* <CustomDropdown
                  isDropdownOpen={isDropdownOpen}
                  mainText="Managed Services"
                  actionOn="hover"
                  onMouseEnter={() => setIsDropdownOpen("managed-service")}
                  onMouseLeave={() => setIsDropdownOpen("")}
                  onClick={() => setIsDropdownOpen("managed-service")}
                  setterKeyword="managed-service"
                  options={MANAGED_SERVICE_OPTIONS}
                /> */}

                <Link
                  href="/my-cart"
                  className={styles.cartCountWrapper}
                  // onClick={handleLinkClick}
                  aria-label="My cart"
                >
                  <BsCart size={22} color="#8a8a8a" />
                  {cartResponse?.count > 0 && (
                    <span className={styles.cartCount}></span>
                  )}
                </Link>
              </div>
              <div
                className={styles.hamburgerMenu}
                onClick={() => setIsSidebarOpen(true)}
              >
                <p className={styles.menuIcon}></p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {pathname !== "/thank-you" && (
        <div className={styles.bottomHeader}>
          <div className="container container-1760">
            <div className="col-lg-12 d-flex align-items-center">
              {/* Workspace Icons */}
              <div
                className={`${styles.workspaceSection} d-flex justify-content-lg-evenly justify-content-between`}
              >
                <div
                  className={`${styles.workspaceBox} text-center`}
                  data-aos="zoom-in"
                  data-aos-easing="linear"
                  data-aos-duration="800"
                >
                  <Link
                    href="/tizzy-mail"
                    onClick={handleLinkClick}
                    className={styles.workspaceA}
                  >
                    <div className={styles.workspaceIcon}>
                      <Image
                        src={tizzyMailImg}
                        alt="Tizzy Mail"
                        width={200}
                        height={100}
                      />
                    </div>
                  </Link>
                </div>

                <div
                  className={`${styles.workspaceBox} text-center`}
                  data-aos="zoom-in"
                  data-aos-easing="linear"
                  data-aos-duration="1200"
                >
                  <Link
                    href="/microsoft-365"
                    onClick={handleLinkClick}
                    className={styles.workspaceA}
                  >
                    <div className={styles.workspaceIcon}>
                      <Image
                        src={microsoftImg}
                        alt="Microsoft 365"
                        width={200}
                        height={100}
                      />
                    </div>
                  </Link>
                </div>

                <div
                  className={`${styles.workspaceBox} text-center`}
                  data-aos="zoom-in"
                  data-aos-easing="linear"
                  data-aos-duration="1000"
                >
                  <Link
                    href="/google-workspace"
                    onClick={handleLinkClick}
                    className={styles.workspaceA}
                  >
                    <div className={styles.workspaceIcon}>
                      <Image
                        src={Google_WorkspaceImg}
                        alt="Google Workspace"
                        width={200}
                        height={100}
                      />
                    </div>
                  </Link>
                </div>
              </div>

              {/* CTA Button */}
              <div
                className={`${styles.workspaceRight} ${styles.workspaceRightDesktop} d-flex justify-content-end`}
              >
                <ArrowButton text="Get Started Now" link="/contact" />
              </div>
            </div>
          </div>
        </div>
      )}

      <Sidebar
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        isDropdownOpen={isDropdownOpen}
        setIsDropdownOpen={setIsDropdownOpen}
        isUserLoginIn={isUserLoginIn}
        userData={userData}
        handleLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />
    </>
  );
};

export default Navbar;
