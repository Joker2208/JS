import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth, db } from "../firebase";
import { createContext, useEffect, useState } from "react";
import { get, ref } from "firebase/database";

export const AuthContext = createContext(null);

// Tracks Firebase login state, fetches users/{uid}/role, and provides login/logout helpers
export function AuthProvider({children}) {
    const [user, setUser] = useState(null);
    const [loading,setLoading] = useState(true);
    const [role, setRole] = useState(null);


    useEffect (() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        setUser(currentUser);

        if(currentUser) {
            try {
                const address = ref(db, `users/${currentUser.uid}/role`);
                const snap = await get(address);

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

    // Wraps Firebase email/password sign-in
    const login = (email,password) => {
        return signInWithEmailAndPassword(auth,email,password)
    }

    // Signs out the current Firebase user
    const logout = () => {
        return signOut(auth)
    }
    return (
        <AuthContext.Provider 
            value={{user,loading,login,logout,role }}>{children}
        </AuthContext.Provider>
    )
}

