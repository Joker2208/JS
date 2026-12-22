import { useDispatch } from 'react-redux';
import { toggleTask, deleteTask } from '../../store/slices/tasksSlices';
import styles from './TaskItem.module.scss';

/**
 * TaskItem displays ONE task row passed in via props from TaskList.
 * It uses `useDispatch` to send sync actions (`toggleTask`, `deleteTask`)
 * directly to the Redux store — no callback props needed from parent!
 */
export default function TaskItem({ task }) {
  // Get the store's `dispatch` function so buttons/inputs can trigger Redux actions
  const dispatch = useDispatch();

  return (
    <li className={styles.item}>
      {/* Checking/unchecking dispatches { type: 'tasks/toggleTask', payload: task.id } */}
      <input
        type="checkbox"
        className={styles.checkbox}
        checked={task.completed}
        onChange={() => dispatch(toggleTask(task.id))}
        aria-label={`Toggle ${task.title}`}
      />

      <div className={styles.content}>
        {/* Add strikethrough class when `task.completed` is true */}
        <span className={`${styles.title} ${task.completed ? styles.completed : ''}`}>
          {task.title}
        </span>
        <div className={styles.meta}>
          {/* Dynamically applies .high, .medium, or .low badge colors from SCSS */}
          <span className={`${styles.badge} ${styles[task.priority]}`}>
            {task.priority}
          </span>
        </div>
      </div>

      {/* Clicking Delete dispatches { type: 'tasks/deleteTask', payload: task.id } */}
      <button
        type="button"
        className={styles.deleteBtn}
        onClick={() => dispatch(deleteTask(task.id))}
        aria-label={`Delete ${task.title}`}
      >
        Delete
      </button>
    </li>
  );
}
