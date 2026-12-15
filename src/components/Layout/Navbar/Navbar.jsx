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

const Navbar = () => {
  function Loader({ loading }) {
    return (
      <div id="loader" className={loading ? "" : "fade-out"}>
        {" "}
        <Image src={logo} alt="Tizzy Cloud Logo" className="logo" />{" "}
        <div className="progress-container">
          {" "}
          <div
            className="progress-bar"
            id="progress"
            style={{ width: "100%" }}
          ></div>{" "}
        </div>{" "}
        <p className="loading-text">Loading...</p>{" "}
      </div>
    );
  }

  const [isDropdownOpen, setIsDropdownOpen] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isUserLoginIn, setIsUserLoginIn] = useState(false);
  const [userData, setUserData] = useState(null);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef(null);
  const router = useRouter();
  // const isUserLoginIn = (() => {
  //   try {
  //     const cookie = Cookies.get("userData");
  //     if (!cookie) return false;

  //     const parsed = JSON.parse(cookie);
  //     return Object.keys(parsed).length > 0;
  //   } catch {
  //     return false;
  //   }
  // })();
  // const userData = (() => {
  //   try {
  //     const cookie = Cookies.get("userData");
  //     if (!cookie) return null;

  //     const parsed = JSON.parse(cookie);
  //     return parsed;
  //   } catch (error) {
  //     return null;
  //   }
  // })();

  const [loading, setLoading] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    try {
      const cookie = Cookies.get("userData");
      const parsed = cookie ? JSON.parse(cookie) : null;

      if (parsed && Object.keys(parsed).length > 0) {
        setIsUserLoginIn(true);
        setUserData(parsed);
      } else {
        setIsUserLoginIn(false);
        setUserData(null);
      }
    } catch {
      setIsUserLoginIn(false);
      setUserData(null);
    }
  }, [pathname]);

  const MANAGED_SERVICE_OPTIONS = [
    {
      label: "Migration",
      link: "/migration",
    },
    {
      label: "Backup & Restore",
      link: "#",
    },
  ];
  const navRef = useRef(null);

  useEffect(() => {
    setLoading(false);
  }, [pathname]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 3500); // 3.5 sec delay

    return () => clearTimeout(timer);
  }, [pathname]);

  const handleLinkClick = () => {
    setLoading(true);
  };

  const handleLogout = () => {
    Cookies.remove("userData");
    setIsProfileDropdownOpen(false);
    setIsUserLoginIn(false);
    setUserData(null);
    router.reload();
  };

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

      if (window.scrollY > 45) {
        navRef.current.classList.add(styles.fixedNav);
      } else {
        navRef.current.classList.remove(styles.fixedNav);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);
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
                  <a href="tel:+919925992599">
                    <Image
                      src={helplineImg}
                      alt="Helpline"
                      width={20}
                      height={20}
                    />{" "}
                    +91 9925 9925 99
                  </a>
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
                      onClick={() =>
                        setIsProfileDropdownOpen((prev) => !prev)
                      }
                      aria-expanded={isProfileDropdownOpen}
                      aria-haspopup="true"
                    >
                      <div className={styles.profileAvatar}>
                        {userData?.name?.charAt(0)?.toUpperCase() || ""}
                      </div>
                      <span className={`${styles.profileNameTop} d-none d-md-inline`}>
                        {userData?.name || ""}
                      </span>
                    </button>

                    {isProfileDropdownOpen && (
                      <div className={styles.profileMenu}>
                        <div className={styles.profileMenuHeader}>
                          <div className={styles.profileMenuAvatar}>
                            {userData?.name?.charAt(0)?.toUpperCase() || ""}
                          </div>
                          <p className={styles.profileMenuName}>
                            {userData?.name || ""}
                          </p>
                        </div>

                        <div className={styles.profileMenuBody}>
                          <Link
                            href="/dashboard"
                            className={styles.profileMenuItem}
                            onClick={() => {
                              setIsProfileDropdownOpen(false);
                              handleLinkClick();
                            }}
                          >
                            <FaRegUser size={16} />
                            <span>My Profile</span>
                          </Link>
                          <Link
                            href="/my-orders"
                            className={styles.profileMenuItem}
                            onClick={() => {
                              setIsProfileDropdownOpen(false);
                              handleLinkClick();
                            }}
                          >
                            <BsBoxSeam size={16} />
                            <span>My Orders</span>
                          </Link>

                          <button
                            type="button"
                            className={styles.profileLogoutBtn}
                            onClick={handleLogout}
                          >
                            <IoPowerOutline size={16} />
                            <span>Logout</span>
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
                    <Link href="auth/login">Log In</Link>
                    <span> / </span>
                    <Link href="/auth/signup">Sign Up</Link>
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
              <Link href="/">
                <Image
                  src={mainLogo}
                  className={styles.mainLogo}
                  width={800}
                  height={800}
                  alt="logo"
                />
              </Link>
              <div className={styles.menuLinks}>
                <Link href={"/tizzy-mail"} onClick={handleLinkClick}>
                  Tizzy Mail
                </Link>
                <Link href={"/cloud-microsoft-365"} onClick={handleLinkClick}>
                  Microsoft 365
                </Link>
                <Link href={"/google-workspace"} onClick={handleLinkClick}>
                  Google Workspace
                </Link>
                <Link href={"/migration"} onClick={handleLinkClick}>
                  Migration
                </Link>
                <CustomDropdown
                  isDropdownOpen={isDropdownOpen}
                  mainText={"Managed Services"}
                  actionOn={"hover"}
                  onMouseEnter={() => setIsDropdownOpen("managed-service")}
                  onMouseLeave={() => setIsDropdownOpen("")}
                  onClick={() => setIsDropdownOpen("managed-service")}
                  setterKeyword="managed-service"
                  options={MANAGED_SERVICE_OPTIONS}
                />

                <Link href={"/my-cart"} className={styles.cartCountWrapper}>
                  <BsCart size={22} color="#8a8a8a" />
                  <span className={styles.cartCount}>01</span>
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
                    href="/cloud-microsoft-365"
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
                <ArrowButton text="Get Start Now" link="/contact" />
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
      />
    </>
  );
};

export default Navbar;
