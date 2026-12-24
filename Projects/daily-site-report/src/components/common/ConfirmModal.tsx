// Import shared modal styles for consistent warning/danger confirmation dialogs
import modalStyles from "../../styles/Modal.module.scss";

export interface ConfirmModalProps {
  title: string,
  message: string,
  confirmLabel?: string,
  tone?: "danger" | "primary" | "warning",
  busy?: boolean,
  onConfirm: () => void,
  onCancel: () => void
}

// Reusable confirmation warning popup before destructive actions (suspend, reactivate, delete)
const ConfirmModal = ({
  tone = "danger",
  title,
  message,
  confirmLabel = "Confirm",
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) => {
  const isDanger = tone === "danger";

  return (
    <div className={modalStyles.backdrop} role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
      <div className={`${modalStyles.dialog} ${isDanger ? modalStyles.dialogDanger : modalStyles.dialogWarning}`}>
        <div className={modalStyles.header}>
          <h3 id="confirm-modal-title" className={modalStyles.title}>{title}</h3>
          <button
            type="button"
            onClick={onCancel}
            className={modalStyles.closeBtn}
            aria-label="Close"
            disabled={busy}
          >
            ×
          </button>
        </div>

        <div className={modalStyles.body}>
          <p style={{ margin: 0 }}>{message}</p>
        </div>

        <div className={modalStyles.actions}>
          <button type="button" onClick={onCancel} className={modalStyles.cancelBtn} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={isDanger ? modalStyles.dangerBtn : modalStyles.primaryBtn}
            disabled={busy}
          >
            {busy ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
