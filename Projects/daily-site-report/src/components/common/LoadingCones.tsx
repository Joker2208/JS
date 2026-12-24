// Import CSS module styles for centered layout and cone bounce animation
import styles from "../../styles/LoadingCones.module.scss";

// Single animated SVG traffic cone used inside LoadingCones
function TinyCone() {
  return (
    <svg
      className={styles.cone}
      width="38"
      height="38"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      {/* Orange cone body, two white reflective stripes, and darker base */}
      <path d="M13 4h6l4 21H9L13 4z" fill="#c2410c" />
      <path d="M11.8 11h8.4l.7 3.8H11.1l.7-3.8z" fill="#ffffff" />
      <path d="M10.4 18.5h11.2l.7 3.5H9.7l.7-3.5z" fill="#ffffff" />
      <rect x="5" y="25" width="22" height="3.5" rx="1.5" fill="#9a3412" />
    </svg>
  );
}

// Centered hopping 3-cone loader shown while auth or Firebase data is fetching
const LoadingCones = ({ message = "Loading...", fullPage = false }) => {
  return (
    // Use taller fullPage wrapper during initial App boot, or compact wrapper inside a portal
    <div
      className={fullPage ? `${styles.wrap} ${styles.fullPage}` : styles.wrap}
      role="status"
      aria-live="polite"
    >
      {/* Render 3 traffic cones side by side with staggered CSS bounce delays */}
      <div className={styles.cones}>
        <TinyCone />
        <TinyCone />
        <TinyCone />
      </div>
      {/* Status caption below the bouncing cones */}
      <p className={styles.text}>{message}</p>
    </div>
  );
};

export default LoadingCones;
