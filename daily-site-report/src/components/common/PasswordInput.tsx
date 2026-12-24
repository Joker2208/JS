// Import useState to toggle password visibility on this input
import { ChangeEventHandler, useState } from "react";
import styles from "../../styles/PasswordInput.module.scss";

export interface PasswordInputProps {
  value: string,
  onChange: ChangeEventHandler<HTMLInputElement>,
  placeholder?: string,
  required?: boolean,
  minLength?: number,
  autoComplete?: string,
  id?: string
}
// Reusable password input field with an accessible eye/eye-off visibility toggle
const PasswordInput = ({
  value,
  onChange,
  placeholder = "Enter password",
  required = true,
  minLength,
  autoComplete,
  id,
}: PasswordInputProps) => {
  // Tracks whether the plain-text password is currently visible
  const [visible, setVisible] = useState(false);

  return (
    <div className={styles.wrapper}>
      <input
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        className={styles.input}
      />
      {/* Eye icon button flips between masked dots and readable text */}
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        className={styles.eyeBtn}
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
      >
        {visible ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-6.94" />
            <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-3.17 4.49" />
            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
};

export default PasswordInput;
