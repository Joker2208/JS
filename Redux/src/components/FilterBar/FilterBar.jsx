import { useDispatch, useSelector } from "react-redux";
import { setSearchQuery, setStatusFilter, setPriorityFilter, resetFilters } from "../../store/slices/filterSlice";
import { clearComplete } from "../../store/slices/tasksSlices";
import styles from './FilterBar.module.scss';

const FilterBar = () => {
  const dispatch = useDispatch();
  // Reads all active filters from the `filters` slice
  const { search, status, priority } = useSelector((state) => state.filters);
  // Checks `tasks` slice so "Clear completed" only shows when a task is checked off
  const hasCompleted = useSelector((state) => state.tasks.items.some((task) => task.completed));

  return (
    <div className={styles.bar}>
      <div className={styles.topRow}>
        <input
          type="search"
          className={styles.searchInput}
          value={search}
          onChange={(event) => dispatch(setSearchQuery(event.target.value))}
          placeholder="Search tasks"
        />

        <select
          className={styles.prioritySelect}
          value={priority}
          onChange={(event) => dispatch(setPriorityFilter(event.target.value))}
        >
          <option value="all">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      <div className={styles.bottomRow}>
        <div className={styles.tabs}>
          {["all", "active", "completed"].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`${styles.tab} ${status === tab ? styles.active : ""}`}
              onClick={() => dispatch(setStatusFilter(tab))}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <div className={styles.utilityActions}>
          <button type="button" className={styles.clearBtn} onClick={() => dispatch(resetFilters())}>
            Reset
          </button>
          {hasCompleted && (
            <button
              type="button"
              className={`${styles.clearBtn} ${styles.dangerBtn}`}
              onClick={() => dispatch(clearComplete())}
            >
              Clear completed
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
