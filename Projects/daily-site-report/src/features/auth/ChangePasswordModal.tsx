// Import hooks, AuthContext, PasswordInput (with eye icon), and shared modal styles
import { useState } from "react";
import { changePassword } from "./authActions";
import PasswordInput from "../../components/common/PasswordInput";
import modalStyles from "../../styles/Modal.module.scss";
import portalStyles from "../../styles/portal.module.scss";
import type { FormEvent } from "react";

export interface ChangePasswordModalProps {
  onClose: () => void
}

// Modal allowing signed-in users to change their password (Old + New + Confirm with eye toggles)
const ChangePasswordModal = ({ onClose }:ChangePasswordModalProps) => {
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Reauthenticates with old password and updates Firebase password
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (newPass.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPass !== confirmPass) {
      setError("New password and confirm password do not match.");
      return;
    }
    if (oldPass === newPass) {
      setError("New password must be different from your current password.");
      return;
    }

    setSaving(true);
    try {
      await changePassword(oldPass, newPass);
      setOldPass("");
      setNewPass("");
      setConfirmPass("");
      setSuccessMsg("Password updated successfully.");
    } catch (err) {
      err instanceof Error ? err.message : "Failed to change password."
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={modalStyles.backdrop} role="dialog" aria-modal="true" aria-labelledby="change-pass-title">
      <div className={`${modalStyles.dialog} ${modalStyles.dialogWarning}`}>
        <div className={modalStyles.header}>
          <div>
            <h3 id="change-pass-title" className={modalStyles.title}>Change Password</h3>
            <p className={modalStyles.subtitle}>Verify your current password to set a new one</p>
          </div>
          <button type="button" onClick={onClose} className={modalStyles.closeBtn} aria-label="Close">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className={modalStyles.body}>
          <label className={modalStyles.field}>
            Current Password
            <PasswordInput
              value={oldPass}
              onChange={(e) => setOldPass(e.target.value)}
              placeholder="Enter current password"
              autoComplete="current-password"
            />
          </label>

          <label className={modalStyles.field}>
            New Password
            <PasswordInput
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="At least 6 characters"
              minLength={6}
              autoComplete="new-password"
            />
          </label>

          <label className={modalStyles.field}>
            Confirm New Password
            <PasswordInput
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder="Re-enter new password"
              minLength={6}
              autoComplete="new-password"
            />
          </label>

          {error && <p className={portalStyles.calloutDanger}>{error}</p>}
          {successMsg && <p className={portalStyles.calloutSuccess}>{successMsg}</p>}

          <div className={modalStyles.actions}>
            <button type="button" onClick={onClose} className={modalStyles.cancelBtn} disabled={saving}>
              Close
            </button>
            <button type="submit" className={modalStyles.primaryBtn} disabled={saving}>
              {saving ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
