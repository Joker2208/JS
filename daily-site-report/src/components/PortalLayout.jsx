import { useContext, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import styles from "./PortalLayout.module.scss";
import ChangePasswordModal from "./ChangePasswordModal";

// Shared top navigation bar (brand, user email, role badge, Sign Out) wrapping every portal page
const PortalLayout = ({ title, children }) => {

  const [showPassModal, setShowPassModal] = useState(false);
  // Read logged-in user, assigned role string, and logout handler from AuthContext
  const { user, role, logout } = useContext(AuthContext);
  return (
    <div className={styles.shell}>
      {/* Sticky dark-slate header with orange bottom border (hidden when printing Client PDF) */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          {/* Left side: construction cone icon, project title, and active portal context */}
          <div className={styles.brand}>
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path d="M13 4h6l4 21H9L13 4z" fill="#c2410c" />
              <path d="M11.8 11h8.4l.7 3.8H11.1l.7-3.8z" fill="#ffffff" />
              <path d="M10.4 18.5h11.2l.7 3.5H9.7l.7-3.5z" fill="#ffffff" />
              <rect x="5" y="25" width="22" height="3.5" rx="1.5" fill="#9a3412" />
            </svg>
            <div>
              <h1>
                Daily Site Report <span className={styles.portalTag}>· {title}</span>
              </h1>
              <span className={styles.brandSub}>Riverside Tower · Field Logbook · 2026-12-09</span>
            </div>
          </div>

          {/* Right side: user identity, role pill, and Sign Out button */}
          <div className={styles.userBar}>
            <span className={styles.userEmail}>{user?.email}</span>
            <span className={styles.roleBadge}>{role}</span>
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
