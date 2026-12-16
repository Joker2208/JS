import { EmailAuthProvider, reauthenticateWithCredential,updatePassword, createUserWithEmailAndPassword ,onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth, db } from "../firebase";
import { createContext, useEffect, useState } from "react";
import { get, ref, set } from "firebase/database";

export const AuthContext = createContext(null);

// Tracks Firebase login state, fetches users/{uid}/role, and provides login/logout helpers
export function AuthProvider({children}) {
    const [user, setUser] = useState(null);
    const [loading,setLoading] = useState(true);
    const [role, setRole] = useState(null);
    const [suspendedMsg,setSuspendedMsg] = useState("");

    const clearSuspendedMsg = () => {
        setSuspendedMsg("");
    }

    // Subscribe once on mount to Firebase auth changes (login, logout, or session restore)
    useEffect (() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      
        if(currentUser) {
            try {
                // Build a database reference pointing to this user's role path
                const address = ref(db, `users/${currentUser.uid}`);
                // Fetch the role snapshot once from Firebase
                const snap = await get(address);

            // If the role exists in DB, save it; otherwise clear role to trigger "No Role Assigned"
            if(snap.exists()) {
                const profile = snap.val();
                if(profile?.suspended === true){
                    setSuspendedMsg("Your account has been suspended. Please contact your Admin to restore access.");
                    setUser(null);
                    setRole(null);
                    await signOut(auth);
                    setLoading(false);
                    return;
                } else {
                    setUser(currentUser);
                    setRole(profile?.role || null);
                }
            } else {
                setUser(currentUser);
                setRole(null);
            }
        }
            catch {
                setUser(currentUser);
                setRole(null);
            } 
        } else if (!currentUser){
                setRole(null);
                setUser(null)
            }
            setLoading(false);
        });
        return () => unsubscribe();
},[])

    const login = (email,password) => {
        setSuspendedMsg("")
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
    async function changePassword(currentPass, newPass) {
        const cred = EmailAuthProvider.credential(auth.currentUser.email, currentPass);
        await reauthenticateWithCredential(auth.currentUser, cred);
        await updatePassword(auth.currentUser, newPass);
    }
    return (
        <AuthContext.Provider 
            value={{user,loading,login,logout,role,resetPass, register, changePassword,suspendedMsg,clearSuspendedMsg }}>{children}
        </AuthContext.Provider>
    )
}

