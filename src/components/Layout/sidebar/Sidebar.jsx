import React from "react";
import styles from "@/components/Layout/sidebar/Sidebar.module.css";
import Image from "next/image";
import mainLogo from "@/assets/Navbar/mainLogo.png";
import Link from "next/link";
import { IoCloseOutline } from "react-icons/io5";
import CustomDropdown from "@/components/custom-dropdown/CustomDropdown";
import ArrowButton from "@/components/arrow-button/ArrowButton";
import Cookies from "js-cookie";
import { useRouter } from "next/router";
import { setUserData } from "@/redux/slices/userSlice";
import { useLogoutMutation } from "@/redux/apis/loginApi";
import { BiPowerOff } from "react-icons/bi";

const Sidebar = ({
  isSidebarOpen,
  setIsSidebarOpen,
  isDropdownOpen,
  setIsDropdownOpen,
  userData,
  isUserLoginIn,
}) => {
  const router = useRouter();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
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

      setUserData(null);

      setIsSidebarOpen(false);
      router.push("/auth/login");
    }
  };
  const dropdownOptions = {
    manageService: [
      {
        label: "Migration",
        link: "#",
      },
      {
        label: "Backup & Restore",
        link: "#",
      },
    ],
    myAccounts: [
      {
        label: "Webmail Login",
        link: "#",
      },
      {
        label: "Customer Login",
        link: "#",
      },
      {
        label: "Reseller Login",
        link: "#",
      },
    ],
    userDetails: [
      {
        label: "Profile",
        link: "/my-profile",
      },
      {
        label: "My Orders",
        link: "/my-orders",
      },
      // {
      //   label: "Logout",
      //   link: "#",
      //   onClick: handleLogout,
      // },
    ],
  };

  const commonDropdownStyles = {
    wrapper: {
      display: "block",
      position: "relative",
      padding: 0,
    },
    link: {
      padding: "5px",
      fontSize: "16px",
      borderBottom: "none",
    },
    dropdown: {
      width: "100%",
      position: "relative",
    },
  };

  return (
    <>
      {isSidebarOpen && (
        <div
          className={styles.backdrop}
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}
      <div
        className={`${styles.sidebarContainer} ${isSidebarOpen ? styles.openSidebar : styles.closeSidebar}`}
      >
        <div className={styles.sidebarHeader}>
          <Link href={"#"}>
            <Image
              src={mainLogo}
              width={800}
              height={800}
              className={styles.sidebarLogo}
              alt="logo"
            />
          </Link>
          <button
            className={styles.closeBtn}
            onClick={() => setIsSidebarOpen(false)}
          >
            <IoCloseOutline size={24} />
          </button>
        </div>
        <div className={styles.sidebarContent}>
          <ul>
            <li>
              <Link href={"/tizzy-mail"} className={styles.sidebarMenuLinks}>
                Tizzy Mail
              </Link>
            </li>
            <li>
              <Link href={"/microsoft-365"} className={styles.sidebarMenuLinks}>
                Microsoft 365
              </Link>
            </li>
            <li>
              <Link
                href={"/google-workspace"}
                className={styles.sidebarMenuLinks}
              >
                Google Workspace
              </Link>
            </li>
            <li>
              <Link href={"/migration"} className={styles.sidebarMenuLinks}>
                Migration
              </Link>
            </li>
            {/* <li>
              <CustomDropdown
                isDropdownOpen={isDropdownOpen}
                mainText={"Managed Services"}
                actionOn={"hover"}
                onMouseEnter={() => setIsDropdownOpen("managed-service")}
                onMouseLeave={() => setIsDropdownOpen("")}
                onClick={() => setIsDropdownOpen("managed-service")}
                setterKeyword="managed-service"
                options={dropdownOptions?.manageService}
                customStyles={commonDropdownStyles.wrapper}
                linkStyles={commonDropdownStyles.link}
                ddStyles={commonDropdownStyles.dropdown}
              />
            </li> */}
            {/* <li>
              <CustomDropdown
                isDropdownOpen={isDropdownOpen}
                mainText={"My Account"}
                actionOn={"hover"}
                onMouseEnter={() => setIsDropdownOpen("myAccounts")}
                onMouseLeave={() => setIsDropdownOpen("")}
                onClick={() => setIsDropdownOpen("myAccounts")}
                setterKeyword="myAccounts"
                options={dropdownOptions?.myAccounts}
                customStyles={commonDropdownStyles.wrapper}
                linkStyles={commonDropdownStyles.link}
                ddStyles={commonDropdownStyles.dropdown}
              />
            </li> */}
            {isUserLoginIn && (
              <li>
                <CustomDropdown
                  isDropdownOpen={isDropdownOpen}
                  mainText={`Hello, ${userData?.name}`}
                  actionOn={"hover"}
                  onMouseEnter={() => setIsDropdownOpen("userDetails")}
                  onMouseLeave={() => setIsDropdownOpen("")}
                  onClick={() => setIsDropdownOpen("userDetails")}
                  setterKeyword="userDetails"
                  options={dropdownOptions?.userDetails}
                  customStyles={commonDropdownStyles.wrapper}
                  linkStyles={commonDropdownStyles.link}
                  ddStyles={commonDropdownStyles.dropdown}
                />
              </li>
            )}

            <li>
              <Link href={"/about"} className={styles.otherLinks}>
                About Us
              </Link>
            </li>
            <li>
              <Link href={"/partner"} className={styles.otherLinks}>
                Partner with us
              </Link>
            </li>
            <li>
              <Link href={"/contact"} className={styles.otherLinks}>
                Contact Us
              </Link>
            </li>
            <li>
              <ArrowButton text={"GET START NOW"} link={"/contact"} />
            </li>
          </ul>
          {isUserLoginIn && (
            <button
              onClick={handleLogout}
              className="mt-auto w-100 bg-transparent border border-danger border-1 outline-0 p-2 rounded-5"
            >
              {isLoggingOut ? "Logging Out" : "Logout"} <BiPowerOff />
            </button>
          )}
        </div>
      </div>
    </>
  );
};

export default Sidebar;
