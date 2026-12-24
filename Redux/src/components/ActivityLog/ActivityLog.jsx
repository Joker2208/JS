import { useDispatch, useSelector } from 'react-redux';
import { clearActivityLog } from '../../store/slices/uiSlice';
import styles from './ActivityLog.module.scss';

/**
 * ActivityLog reads `state.ui.activityLog`, which is populated automatically
 * by your custom `loggerMiddleware` every time an action passes through the store.
 */
export default function ActivityLog() {
  const dispatch = useDispatch();

  // Subscribe only to `state.ui.activityLog` so this panel updates on new actions
  const logs = useSelector((state) => state.ui.activityLog);

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h2 className={styles.title}>Activity Log</h2>
          <span className={styles.subtitle}>
            Recent actions
          </span>
        </div>

        {/* Dispatches { type: 'ui/clearActivityLog' } to empty the log array */}
        <button
          type="button"
          className={styles.clearBtn}
          onClick={() => dispatch(clearActivityLog())}
          disabled={logs.length === 0}
        >
          Clear
        </button>
      </div>

      {logs.length === 0 ? (
        <div className={styles.empty}>
          No activity yet. Changes will show up here.
        </div>
      ) : (
        <ul className={styles.logList}>
          {logs.map((entry, idx) => (
            /* Colors the left border using .pending, .fulfilled, or .rejected from SCSS */
            <li
              key={`${entry.id}-${idx}`}
              className={`${styles.logItem} ${entry.phase !== 'sync' ? styles[entry.phase] : ''}`}
            >
              <div className={styles.top}>
                <span className={styles.type}>{entry.type}</span>
                <span className={styles.duration}>{entry.durationMs} ms</span>
              </div>
              <div className={styles.meta}>
                <span>{entry.phase}</span>
                <span>{entry.timestamp}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
