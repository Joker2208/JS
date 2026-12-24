import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTasks } from './store/slices/tasksSlices';
import Header from './components/Header/Header';
import TaskForm from './components/TaskForm/TaskForm';
import FilterBar from './components/FilterBar/FilterBar';
import TaskList from './components/TaskList/TaskList';
import ActivityLog from './components/ActivityLog/ActivityLog';
import Toast from './components/Toast/Toast';
import styles from './App.module.scss';

/**
 * App is the top-level layout connecting all components together.
 * It also triggers two app-wide effects powered by Redux:
 *  1. Syncs `state.ui.theme` to `<html data-theme="...">` so global SCSS switches colors.
 *  2. Dispatches the `fetchTasks` async thunk once on initial load.
 */
export default function App() {
  const dispatch = useDispatch();

  // Pull only the values App itself needs from the store
  const theme = useSelector((state) => state.ui.theme);
  const items = useSelector((state) => state.tasks.items);
  const status = useSelector((state) => state.tasks.status);

  // Sync Redux theme -> DOM attribute used by `[data-theme='dark']` in global.scss
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Kick off the initial API fetch once when the store starts in 'idle' status
  useEffect(() => {
    if (status === 'idle') {
      dispatch(fetchTasks(8));
    }
  }, [status, dispatch]);

  // Derived summary counts computed from `state.tasks.items`
  const completedCount = items.filter((t) => t.completed).length;
  const activeCount = items.length - completedCount;

  return (
    <div className={styles.app}>
      <Header />

      <main className={styles.main}>
        {/* Left column: stats, add-task form, filters, and task list */}
        <section className={styles.workspace}>
          <div className={styles.statsRow}>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Total Tasks</span>
              <span className={styles.statValue}>{items.length}</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Active</span>
              <span className={`${styles.statValue} ${styles.accent}`}>{activeCount}</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Completed</span>
              <span className={`${styles.statValue} ${styles.success}`}>{completedCount}</span>
            </div>
          </div>

          <TaskForm />
          <FilterBar />
          <TaskList />
        </section>

        {/* Right column: live middleware inspector panel */}
        <aside className={styles.sidebar}>
          <ActivityLog />
        </aside>
      </main>

      {/* Global notification banner controlled by `state.ui.toast` */}
      <Toast />
    </div>
  );
}
