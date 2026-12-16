// Import React state/context hooks, AuthContext, and LoginPage SCSS styles
import { useState } from "react"
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import styles from "./LoginPage.module.scss"

// Email/password sign-in page using Firebase AuthContext
const LoginPage = () => {
  
// Controlled input values for email, password, error banner, and loading state
const[email, setEmail] = useState("");
const[pass, setPass] = useState("");
const[error, setError] = useState("");
// Read login() helper from AuthContext (calls Firebase signInWithEmailAndPassword)
const {login} = useContext(AuthContext);
// Disables submit button while sign-in request is in flight
const [submitting, setSubmitting] = useState(false);

// Submits credentials to Firebase Auth and displays any sign-in error
async function handleSubmit(e) {
  // Disable button immediately to prevent double clicks
  setSubmitting(true);
  // Stop default browser form reload
  e.preventDefault()
  // Clear any previous error message before retrying
  setError("")
  try {
    // Attempt Firebase Auth sign-in; App.jsx automatically redirects once user & role update
    await login(email,pass)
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
                <path d="M13 4h6l4 21H9L13 4z" fill="#f57c00" />
                <path d="M11.8 11h8.4l.7 3.8H11.1l.7-3.8z" fill="#ffffff" />
                <path d="M10.4 18.5h11.2l.7 3.5H9.7l.7-3.5z" fill="#ffffff" />
                <rect x="5" y="25" width="22" height="3.5" rx="1.5" fill="#e65100" />
              </svg>
            </div>
            <div>
              <h1 className={styles.title}>Daily Site Report</h1>
              <p className={styles.subtitle}>Riverside Tower — Sign In</p>
            </div>
          </div>
            {/* Email input field */}
            <label className={styles.field}> Email
                <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email" required/>
            </label>

            {/* Masked password input field */}
            <label className={styles.field}> Password
                <input 
                type="password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}    
                placeholder="Enter your password" required/>
            </label>

            {/* Submit button swaps label while request is running */}
            <button type="submit" className={styles.submitBtn} disabled={submitting}>{submitting ? "Signing In" : "Sign In"}</button>
            {/* Show error paragraph only when error string is non-empty */}
            { error && 
            <p className={styles.error}>{error}</p>
            }
        </form>
    </div>
  )
}

export default LoginPage