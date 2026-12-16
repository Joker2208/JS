// Import useContext to show the signed-in user's email, role badge, and Sign Out button
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import styles from "./PortalLayout.module.scss";

// Shared top navigation bar (brand, user email, role badge, Sign Out) wrapping every portal page
const PortalLayout = ({ title, children }) => {
  // Read logged-in user, assigned role string, and logout handler from AuthContext
  const { user, role, logout } = useContext(AuthContext);
  return (
    <div className={styles.shell}>
      {/* Sticky dark-slate header with orange bottom border (hidden when printing Client PDF) */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          {/* Left side: construction cone icon + app name + active portal title */}
          <div className={styles.brand}>
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path d="M13 4h6l4 21H9L13 4z" fill="#f57c00" />
              <path d="M11.8 11h8.4l.7 3.8H11.1l.7-3.8z" fill="#ffffff" />
              <path d="M10.4 18.5h11.2l.7 3.5H9.7l.7-3.5z" fill="#ffffff" />
              <rect x="5" y="25" width="22" height="3.5" rx="1.5" fill="#e65100" />
            </svg>
            <h1>
              Daily Site Report <span className={styles.portalTag}>— {title}</span>
            </h1>
          </div>

          {/* Right side: user identity, role pill, and Sign Out button */}
          <div className={styles.userBar}>
            <span className={styles.userEmail}>{user?.email}</span>
            <span className={styles.roleBadge}>{role}</span>
            <button className={styles.signOutBtn} onClick={logout}>
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main page container where each role portal renders its cards */}
      <main className={styles.main}>{children}</main>
    </div>
  );
};

export default PortalLayout;
