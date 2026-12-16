import { useState } from "react"
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import styles from "./LoginPage.module.scss"
import PasswordInput from "../components/PasswordInput";
import modalStyles from "../components/Modal.module.scss"

// Email/password sign-in page using Firebase AuthContext
const LoginPage = () => {

  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const { login, register, resetPass, suspendedMsg, clearSuspendedMsg } = useContext(AuthContext);
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState("login");
  const [info, setInfo] = useState("");

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setInfo("");
  }

  // Submits credentials to Firebase Auth and displays any sign-in error
  async function handleSubmit(e) {
    // Disable button immediately to prevent double clicks
    setSubmitting(true);
    e.preventDefault()
    // Clear any previous error message before retrying
    setError("")
    setInfo("")
    try {
      if (mode === "login") {
        await login(email, pass)

      } else if (mode === "register") {
        await register(email, pass);

      } else if (mode === "reset") {
        await resetPass(email)
        setInfo("Password reset link to your email. Check your inbox or spam folder.")
      }
    } catch (err) {
      // Show Firebase auth failure (wrong password, unknown user, etc.) under the button
      setError(err.message)
    }
    finally {
      // Always re-enable the button whether sign-in succeeded or failed
      setSubmitting(false)
    }
  }
  return (
    <div className={styles.page}>
      {/* Centered sign-in card with construction orange top accent */}
      <form onSubmit={(e) => handleSubmit(e)} className={styles.card}>
        {/* Branding row with traffic cone icon and project title */}
        <div className={styles.header}>
          <div className={styles.coneBadge} aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
              <path d="M13 4h6l4 21H9L13 4z" fill="#c2410c" />
              <path d="M11.8 11h8.4l.7 3.8H11.1l.7-3.8z" fill="#ffffff" />
              <path d="M10.4 18.5h11.2l.7 3.5H9.7l.7-3.5z" fill="#ffffff" />
              <rect x="5" y="25" width="22" height="3.5" rx="1.5" fill="#9a3412" />
            </svg>
          </div>
          <div>
            <h1 className={styles.title}>Daily Site Report</h1>
            <p className={styles.subtitle}>
              {  mode === "register" ? "Riverside Tower — Create Account"
                : mode === "reset" ? "Riverside Tower — Reset Password"
                : "Riverside Tower — Sign In"}
            </p>
          </div>
        </div>
        {/* Email input field */}
        <label className={styles.field}> Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email" required />
        </label>

        {/* Masked password input field */}
        {mode !== "reset" && 
        <label className={styles.field}> Password
          <PasswordInput 
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            placeholder="Enter your password" required />
        </label>
        }

        {/* Submit button swaps label while request is running */}
        <button type="submit" className={styles.submitBtn} disabled={submitting}>
              {mode === "reset" ? submitting ? "Sending..." : "Send Reset Link"
              : mode === "register" ? submitting ? "Creating Account..." : "Create Account"
              : submitting ? "Logging in..." : "Login"}
        </button>

        {/* Show error paragraph only when error string is non-empty */}
        {error &&
          <p className={styles.error}>{error}</p>
        } 

        {info && 
          <p className={styles.success}>{info}</p>
        }
       <div className={styles.linkRow}>
         {mode === "login" && (
          <>
            <button type="button" onClick={() => switchMode("reset")} className={styles.textLink}>
              Forgot password?
            </button> <br />
            <button type="button" onClick={() => switchMode("register")} className={styles.textLink}>
              Create an account
            </button>
          </>
        )}

        {mode === "register" && (
          <button type="button" onClick={() => switchMode("login")} className={styles.textLink}>
            Already have an account? Sign In
          </button>
        )}

        {mode === "reset" && (
          <button type="button" onClick={() => switchMode("login")} className={styles.textLink}>
            Back to Sign In
          </button>
        )}
      </div>
      </form>

      {/* Warning popup displayed when a suspended user attempts to sign in */}
      {suspendedMsg && (
        <div className={modalStyles.backdrop} role="dialog" aria-modal="true" aria-labelledby="suspended-title">
          <div className={`${modalStyles.dialog} ${modalStyles.dialogDanger}`}>
            <div className={modalStyles.header}>
              <h3 id="suspended-title" className={modalStyles.title}>Account Suspended</h3>
            </div>
            <div className={modalStyles.body}>
              <p style={{ margin: 0 }}>{suspendedMsg}</p>
            </div>
            <div className={modalStyles.actions}>
              <button type="button" onClick={clearSuspendedMsg} className={modalStyles.dangerBtn}>
                OK, Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default LoginPage