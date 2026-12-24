// Import Link for navigating back to the user's authorized role portal
import { Link } from "react-router-dom";
import styles from "../../styles/RoleStatusScreen.module.scss";

export interface RoleStatusScreenProps {
  tone?: "danger" | "warning",
  badge: string,
  title: string,
  description: string,
  email?: string | null,
  role?: string | null,
  requestedRole?: string,
  actionTo?: string | null,
  actionLabel?: string | null,
  onSignOut?: () => void
}

// Reusable Site Field Logbook card for Access Denied and No Role Assigned screens
const RoleStatusScreen = ({
  tone = "danger",
  badge,
  title,
  description,
  email,
  role,
  requestedRole,
  actionTo = null,
  actionLabel = null,
  onSignOut,
}: RoleStatusScreenProps) => {
  // Choose red danger styling for Access Denied or amber warning styling for unassigned accounts
  const isDanger = tone === "danger";

  return (
    <div className={styles.page}>
      <div className={`${styles.card} ${isDanger ? styles.cardDanger : styles.cardWarning}`}>
        {/* Top header with lock/shield SVG icon, small status tag, and clear heading */}
        <div className={styles.header}>
          <div className={isDanger ? styles.iconBoxDanger : styles.iconBoxWarning} aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </div>
          <div>
            <span className={isDanger ? styles.badgeDanger : styles.badgeWarning}>{badge}</span>
            <h2 className={styles.title}>{title}</h2>
          </div>
        </div>

        {/* Plain-English explanation of why this portal is blocked */}
        <p className={styles.description}>{description}</p>

        {/* Account context box showing signed-in email, assigned role, and requested route */}
        <div className={styles.detailsBox}>
          {email && (
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Signed in as</span>
              <span className={styles.detailValue}>{email}</span>
            </div>
          )}
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Assigned role</span>
            <span className={styles.detailValue}>{role || "none"}</span>
          </div>
          {requestedRole && (
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Requested portal</span>
              <span className={styles.detailValue}>/{requestedRole}</span>
            </div>
          )}
        </div>

        {/* Action row: primary button back to user's own portal (if any) + Sign Out */}
        <div className={styles.actions}>
          {actionTo && actionLabel && (
            <Link to={actionTo} className={styles.primaryLink}>
              {actionLabel}
            </Link>
          )}
          <button type="button" onClick={onSignOut} className={styles.secondaryBtn}>
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoleStatusScreen;
