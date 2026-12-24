import { initializeApp, deleteApp } from "firebase/app";
import { initializeAuth, browserSessionPersistence, createUserWithEmailAndPassword, inMemoryPersistence,signOut } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";

// Read Firebase project keys safely from Vite environment variables (.env or Vercel settings)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Create the main Firebase app instance using the config above
const app = initializeApp(firebaseConfig);

// Create shared auth instance configured with tab-only session storage (auto-logout on tab close)
export const auth = initializeAuth(app,{persistence : browserSessionPersistence});
// Create shared Realtime Database instance for reading/writing site data, sign-offs, and reports
export const db = getDatabase(app);
export const storage = getStorage(app);
export async function createAccountAsAdmin(email: string, password: string) {
  const tempApp = initializeApp(firebaseConfig, "AdminUserCreator-" + Date.now());
  const tempAuth = initializeAuth(tempApp, {persistence: inMemoryPersistence});
  try {
    const cred = await createUserWithEmailAndPassword(tempAuth,email,password);
    await signOut(tempAuth);
    return cred.user
  } finally {
    await deleteApp(tempApp);
  }
} 