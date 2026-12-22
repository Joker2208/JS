import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { hideToast } from '../../store/slices/uiSlice';
import styles from './Toast.module.scss';

/**
 * Toast listens to `state.ui.toast` (set by `loggerMiddleware` via `showToast`).
 * It auto-dismisses after 3 seconds by dispatching `hideToast()`.
 */
export default function Toast() {
  const dispatch = useDispatch();

  // `toast` is either null (hidden) or { message, variant }
  const toast = useSelector((state) => state.ui.toast);

  // Start a 3-second auto-hide timer whenever a new toast appears
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      dispatch(hideToast());
    }, 3000);

    // Cleanup cancels the old timer if another toast replaces it or component unmounts
    return () => clearTimeout(timer);
  }, [toast, dispatch]);

  // Render nothing when there is no active toast
  if (!toast) return null;

  return (
    <div className={`${styles.toast} ${styles[toast.variant] || ''}`} role="status">
      <span>{toast.message}</span>
      <button
        type="button"
        className={styles.closeBtn}
        onClick={() => dispatch(hideToast())}
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  );
}
