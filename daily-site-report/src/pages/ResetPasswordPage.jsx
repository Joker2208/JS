// Import React hooks, URL query reader, Firebase password reset verification/confirmation, and UI components
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { auth } from "../firebase";
import PasswordInput from "../components/PasswordInput";
import styles from "./LoginPage.module.scss";

// Custom Password Reset page opened from the reset-email button (/reset-password?oobCode=...)
const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  // Firebase passes the one-time action code as ?oobCode=...
  const oobCode = searchParams.get("oobCode") || "";

  const [targetEmail, setTargetEmail] = useState("");
  const [verifying, setVerifying] = useState(true);
  const [codeError, setCodeError] = useState("");

  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [done, setDone] = useState(false);

  // Verify the Firebase reset code as soon as the page loads
  useEffect(() => {
    let active = true;
    async function checkCode() {
      if (!oobCode) {
        if (active) {
          setCodeError("Missing or invalid reset link. Request a new password reset email.");
          setVerifying(false);
        }
        return;
      }
      try {
        // Returns the account email tied to this oobCode if still valid and unused
        const email = await verifyPasswordResetCode(auth, oobCode);
        if (active) setTargetEmail(email);
      } catch (err) {
        if (active) setCodeError(err.message || "Reset link has expired or already been used.");
      } finally {
        if (active) setVerifying(false);
      }
    }
    checkCode();
    return () => {
      active = false;
    };
  }, [oobCode]);

  // Validates matching new passwords and applies the reset with Firebase Auth
  async function handleResetSubmit(e) {
    e.preventDefault();
    setSubmitError("");

    if (newPass.length < 6) {
      setSubmitError("Password must be at least 6 characters.");
      return;
    }
    if (newPass !== confirmPass) {
      setSubmitError("Passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      await confirmPasswordReset(auth, oobCode, newPass);
      setDone(true);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.coneBadge} aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
              <path d="M13 4h6l4 21H9L13 4z" fill="#c2410c" />
              <path d="M11.8 11h8.4l.7 3.8H11.1l.7-3.8z" fill="#ffffff" />
              <path d="M10.4 18.5h11.2l.7 3.5H9.7l.7-3.5z" fill="#ffffff" />
              <rect x="5" y="25" width="22" height="3.5" rx="1.5" fill="#9a3412" />
            </svg>
          </div>
          <div>
            <h1 className={styles.title}>Reset Password</h1>
            <p className={styles.subtitle}>
              {targetEmail ? `Account: ${targetEmail}` : "Riverside Tower — Field Logbook"}
            </p>
          </div>
        </div>

        {verifying && <p className={styles.subtitle}>Verifying reset link...</p>}

        {!verifying && codeError && (
          <>
            <p className={styles.error}>{codeError}</p>
            <div className={styles.linkRow}>
              <Link to="/login" className={styles.textLink}>
                Back to Sign In
              </Link>
            </div>
          </>
        )}

        {!verifying && !codeError && done && (
          <>
            <p className={styles.success}>
              Your password has been updated. You can now sign in with your new password.
            </p>
            <Link to="/login" className={styles.submitBtn} style={{ textAlign: "center", textDecoration: "none" }}>
              Go to Sign In
            </Link>
          </>
        )}

        {!verifying && !codeError && !done && (
          <form onSubmit={handleResetSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <label className={styles.field}>
              New Password
              <PasswordInput
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="At least 6 characters"
                minLength={6}
                autoComplete="new-password"
              />
            </label>

            <label className={styles.field}>
              Confirm New Password
              <PasswordInput
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="Re-enter new password"
                minLength={6}
                autoComplete="new-password"
              />
            </label>

            <button type="submit" className={styles.submitBtn} disabled={saving}>
              {saving ? "Saving..." : "Save New Password"}
            </button>

            {submitError && <p className={styles.error}>{submitError}</p>}
          </form>
        )}
      </div>
    </div>
  );
};

export default ResetPasswordPage;
