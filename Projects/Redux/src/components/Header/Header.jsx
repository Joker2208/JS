import { useDispatch, useSelector } from "react-redux";
import { toggleTheme } from "../../store/slices/uiSlice";
import { fetchTasks } from "../../store/slices/tasksSlices";
import styles from "./Header.module.scss";

const Header = () => {
  // Get `dispatch` so button clicks can send actions to the Redux store
  const dispatch = useDispatch();
  // Read the current theme (`'light'` or `'dark'`) from the `ui` slice
  const theme = useSelector((state) => state.ui.theme);
  // Read the async fetch status from the `tasks` slice to disable the button while loading
  const status = useSelector((state) => state.tasks.status);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <div className={styles.logo}>T</div>
          <h1 className={styles.title}>TaskFlow</h1>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => dispatch(toggleTheme())}
          >
            {theme === "dark" ? "Light theme" : "Dark theme"}
          </button>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => dispatch(fetchTasks(8))}
            disabled={status === "loading"}
          >
            {status === "loading" ? "Loading..." : "Fetch tasks"}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
