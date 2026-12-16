import { createUserWithEmailAndPassword ,onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth, db } from "../firebase";
import { createContext, useEffect, useState } from "react";
import { get, ref, set } from "firebase/database";

export const AuthContext = createContext(null);

// Tracks Firebase login state, fetches users/{uid}/role, and provides login/logout helpers
export function AuthProvider({children}) {
    const [user, setUser] = useState(null);
    const [loading,setLoading] = useState(true);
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
                setRole(null);
            } 
        } else {
                setRole(null);
            }
            setLoading(false);
        });
        return () => unsubscribe();
},[])

    const login = (email,password) => {
        return signInWithEmailAndPassword(auth,email,password)
    }

    const logout = () => {
        return signOut(auth)
    }

    const resetPass = (email) => {
        return sendPasswordResetEmail(auth,email);
    }

    const register = async (email,password) => {
        const cred = await createUserWithEmailAndPassword(auth,email,password);
        await set(ref(db, "users/" + cred.user.uid),
        {email: cred.user.email, role: null, createdAt: Date.now()});
        return cred;
    }
    return (
        <AuthContext.Provider 
            value={{user,loading,login,logout,role,resetPass, register }}>{children}
        </AuthContext.Provider>
    )
}

