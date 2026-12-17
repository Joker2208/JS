import { useContext, useState } from "react";
import { SiteContext } from "../context/siteContext";
import { AuthContext } from "../context/AuthContext";
import styles from "./PortalLayout.module.scss";
import ChangePasswordModal from "./ChangePasswordModal";
import SiteLogo from "./SiteLogo";
import ThemeToggle from "./ThemeToggle";

// Shared top navigation bar (brand, user email, role badge, Sign Out) wrapping every portal page
const PortalLayout = ({ title, children }) => {

  const [showPassModal, setShowPassModal] = useState(false);
  // Read logged-in user, assigned role string, and logout handler from AuthContext
  const { user, role, logout } = useContext(AuthContext);
  const {accessibleSites, activeSite, activeSiteId, setActiveSiteId} = useContext(SiteContext);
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
              <select
                className={styles.siteSelect}
                aria-label="Select project site"
                value={activeSiteId}
                onChange={(e) => setActiveSiteId(e.target.value)}
              >
                {accessibleSites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
            <span className={styles.userEmail}>{user?.email}</span>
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
    </div>
  );
};

export default PortalLayout;
