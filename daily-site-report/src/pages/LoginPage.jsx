import { useState } from "react"
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import styles from "./LoginPage.module.scss"

// Email/password sign-in page using Firebase AuthContext
const LoginPage = () => {
  
const[email, setEmail] = useState("");
const[pass, setPass] = useState("");
const[error, setError] = useState("");
const {login} = useContext(AuthContext);
const [submitting, setSubmitting] = useState(false);

// Submits credentials to Firebase Auth and displays any sign-in error
async function handleSubmit(e) {
  setSubmitting(true);
  e.preventDefault()
  setError("")
  try {
    await login(email,pass)
  } catch (err) {
    setError(err.message)
  }
  finally {
    setSubmitting(false)
  }
}
  return (
    <div className={styles.page}>
        <form onSubmit={(e) => handleSubmit(e)} className={styles.card}>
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
            <label className={styles.field}> Email
                <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email" required/>
            </label>

            <label className={styles.field}> Password
                <input 
                type="password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}    
                placeholder="Enter your password" required/>
            </label>

            <button type="submit" className={styles.submitBtn} disabled={submitting}>{submitting ? "Signing In" : "Sign In"}</button>
            { error && 
            <p className={styles.error}>{error}</p>
            }
        </form>
    </div>
  )
}

export default LoginPage