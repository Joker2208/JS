import { useDispatch, useSelector } from 'react-redux';
import { fetchTasks } from '../../store/slices/tasksSlices';
import TaskItem from '../TaskItem/TaskItem';
import styles from './TaskList.module.scss';

/**
 * TaskList shows how ONE component can combine data from TWO slices
 * (`state.tasks` + `state.filters`) merged by `combineReducers` in rootReducer.js.
 */
export default function TaskList() {
  const dispatch = useDispatch();

  // Read task data + async thunk lifecycle state from the `tasks` slice
  const { items, status, error } = useSelector((state) => state.tasks);

  // Read active search/status/priority filters from the `filters` slice
  // (Renamed `status` to `statusFilter` so it doesn't collide with `tasks.status`)
  const { search, status: statusFilter, priority } = useSelector(
    (state) => state.filters
  );

  // Derive the visible list on the fly by applying all 3 filters together
  const filteredTasks = items.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && !task.completed) ||
      (statusFilter === 'completed' && task.completed);
    const matchesPriority = priority === 'all' || task.priority === priority;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.heading}>Tasks</span>
        <span className={styles.count}>
          Showing {filteredTasks.length} of {items.length}
        </span>
      </div>

      {/* State 1: createAsyncThunk is currently running (`fetchTasks.pending`) */}
      {status === 'loading' && (
        <div className={styles.stateBox}>
          <div className={styles.spinner} />
          <p>Loading tasks...</p>
        </div>
      )}

      {/* State 2: createAsyncThunk failed (`fetchTasks.rejected`) */}
      {status === 'rejected' && (
        <div className={styles.errorBox}>
          <strong>Error loading tasks:</strong>
          <span>{error}</span>
          {/* Retry simply re-dispatches the same async thunk */}
          <button
            type="button"
            className={styles.retryBtn}
            onClick={() => dispatch(fetchTasks(8))}
          >
            Retry
          </button>
        </div>
      )}

      {/* State 3: Loaded OK, but no tasks match the current filters */}
      {status !== 'loading' && status !== 'rejected' && filteredTasks.length === 0 && (
        <div className={styles.stateBox}>
          <p>No tasks match your current filters.</p>
        </div>
      )}

      {/* State 4: Render each matching task row */}
      {status !== 'loading' && status !== 'rejected' && filteredTasks.length > 0 && (
        <ul className={styles.list}>
          {filteredTasks.map((task) => (
            <TaskItem key={task.id} task={task} />
          ))}
        </ul>
      )}
    </div>
  );
}
