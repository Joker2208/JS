import { useEffect, useRef, useState } from "react";
import { logout } from "../../features/auth/authActions";
import {
  selectAccessibleSites,
  selectActiveSite,
  selectActiveSiteId,
  setActiveSiteId,
} from "../../store/siteSlice";
import styles from "../../styles/PortalLayout.module.scss";
import ChangePasswordModal from "../../features/auth/ChangePasswordModal";
import ProfileModal from "../../features/auth/ProfileModal";
import SiteLogo from "../common/SiteLogo";
import ThemeToggle from "../common/ThemeToggle";
import { useAppDispatch } from "../../store/hooks";
import { useAppSelector } from "../../store/hooks";
import type { ReactNode } from "react";

export interface PortalLayoutProps {
  title: string,
  children: ReactNode
}

// Shared top navigation bar (brand, user email, role badge, Sign Out) wrapping every portal page
const PortalLayout = ({ title, children }: PortalLayoutProps) => {

  const [showPassModal, setShowPassModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [siteMenuOpen, setSiteMenuOpen] = useState(false);
  const sitePickerRef = useRef <HTMLDivElement | null>(null);
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const role = useAppSelector((state) => state.auth.role);
  const displayName = useAppSelector((state) => state.auth.displayName);
  const photoUrl = useAppSelector((state) => state.auth.photoUrl);
  const accessibleSites = useAppSelector(selectAccessibleSites);
  const activeSite = useAppSelector(selectActiveSite);
  const activeSiteId = useAppSelector(selectActiveSiteId);
  const shownName = displayName || user?.email;
  const avatarInitial = (shownName || "U")[0].toUpperCase();

  useEffect(() => {
    if (!siteMenuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (sitePickerRef.current && !sitePickerRef.current.contains(e.target as Node)) {
        setSiteMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setSiteMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [siteMenuOpen]);
  return (
    <div className={styles.shell}>
      {/* Sticky dark-slate header with orange bottom border (hidden when printing Client PDF) */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          {/* Left side: steel under-construction banner logo, project title, and active portal context */}
          <div className={styles.brand}>
            <SiteLogo size={42} />
            <div>
              <h1>
                Daily Site Report <span className={styles.portalTag}>· {title}</span>
              </h1>
              <span className={styles.brandSub}>
                {activeSite ? `${activeSite.name}${activeSite.location ? ` · ${activeSite.location}` : ""}` : "No site assigned"} · Field Logbook
              </span>
            </div>
          </div>

          {/* Right side: user identity, role pill, theme toggle, Password, and Sign Out */}
          <div className={styles.userBar}>
            {accessibleSites.length > 0 && (
              <div className={styles.sitePicker} ref={sitePickerRef}>
                <button
                  type="button"
                  className={styles.siteTrigger}
                  aria-haspopup="listbox"
                  aria-expanded={siteMenuOpen}
                  onClick={() => setSiteMenuOpen((open) => !open)}
                >
                  <svg
                    className={styles.sitePinIcon}
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span className={styles.siteTriggerLabel}>{activeSite?.name || "Select site"}</span>
                  <svg
                    className={siteMenuOpen ? `${styles.siteChevron} ${styles.siteChevronOpen}` : styles.siteChevron}
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>

                {siteMenuOpen && (
                  <ul className={styles.siteMenu} role="listbox" aria-label="Project sites">
                    {accessibleSites.map((s) => {
                      const isActive = s.id === activeSiteId;
                      return (
                        <li key={s.id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            className={isActive ? `${styles.siteOption} ${styles.siteOptionActive}` : styles.siteOption}
                            onClick={() => {
                              dispatch(setActiveSiteId(s.id));
                              setSiteMenuOpen(false);
                            }}
                          >
                            <span className={styles.siteOptionText}>
                              <span className={styles.siteOptionName}>{s.name}</span>
                              {s.location && <span className={styles.siteOptionSub}>{s.location}</span>}
                            </span>
                            {isActive && (
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M20 6 9 17l-5-5" />
                              </svg>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
            <button
              type="button"
              className={styles.profileBtn}
              onClick={() => setShowProfileModal(true)}
              title="Edit name & profile picture"
            >
              {photoUrl ? (
                <img src={photoUrl} alt={shownName} className={styles.avatarImg} />
              ) : (
                <span className={styles.avatarInitial}>{avatarInitial}</span>
              )}
              <span className={styles.userEmail}>{shownName}</span>
            </button>
            <span className={styles.roleBadge}>{role}</span>
            <ThemeToggle />
            <button type="button" className={styles.signOutBtn} onClick={() => setShowPassModal(true)}>Password</button>
            <button className={styles.signOutBtn} onClick={logout}>
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main page container where each role portal renders its cards */}
      <main className={styles.main}>{children}</main>
      {showPassModal && 
      <ChangePasswordModal onClose={() => setShowPassModal(false)} />}
      {showProfileModal &&
      <ProfileModal onClose={() => setShowProfileModal(false)} />}
    </div>
  );
};

export default PortalLayout;
