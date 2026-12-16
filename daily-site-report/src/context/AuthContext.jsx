// Import Firebase Auth listeners and sign-in/sign-out methods
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
// Import our initialized Firebase auth and database instances
import { auth, db } from "../firebase";
// Import React context and state/effect hooks
import { createContext, useEffect, useState } from "react";
// Import Realtime Database read helpers to fetch the user's assigned role
import { get, ref } from "firebase/database";

// Create AuthContext so any component can call useContext(AuthContext) to read user/role/login/logout
export const AuthContext = createContext(null);

// Tracks Firebase login state, fetches users/{uid}/role, and provides login/logout helpers
export function AuthProvider({children}) {
    // Stores the Firebase user object (or null if signed out)
    const [user, setUser] = useState(null);
    // True until Firebase finishes checking whether a session exists in browser storage
    const [loading,setLoading] = useState(true);
    // Stores the user's role string (e.g., "supervisor", "manager", "client") or null
    const [role, setRole] = useState(null);


    // Subscribe once on mount to Firebase auth changes (login, logout, or session restore)
    useEffect (() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        // Save the current Firebase user (or null) in state
        setUser(currentUser);

        // If a user is signed in, look up their role under users/{uid}/role in Realtime Database
        if(currentUser) {
            try {
                // Build a database reference pointing to this user's role path
                const address = ref(db, `users/${currentUser.uid}/role`);
                // Fetch the role snapshot once from Firebase
                const snap = await get(address);

            // If the role exists in DB, save it; otherwise clear role to trigger "No Role Assigned"
            if(snap.exists()) {
                setRole(snap.val());
            } else {
                setRole(null);
            }
        }
            catch {
                // If reading the role fails (network/permission error), treat role as unassigned
                setRole(null);
            } 
        } else {
                // No signed-in user: clear any previous role
                setRole(null);
            }
            // Auth and role check are finished, so routes can now render
            setLoading(false);
        });
        // Clean up the Firebase listener when AuthProvider unmounts
        return () => unsubscribe();
},[])

    // Helper called by LoginPage to sign in with email and password
    const login = (email,password) => {
        return signInWithEmailAndPassword(auth,email,password)
    }

    // Helper called by PortalLayout / ProtectedRoute to sign the current user out
    const logout = () => {
        return signOut(auth)
    }
    return (
        // Share auth state and helper functions with all child components
        <AuthContext.Provider 
            value={{user,loading,login,logout,role }}>{children}
        </AuthContext.Provider>
    )
}

