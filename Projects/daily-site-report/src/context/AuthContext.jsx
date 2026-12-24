import { EmailAuthProvider, reauthenticateWithCredential,updatePassword, createUserWithEmailAndPassword ,onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth, db } from "../firebase";
import { createContext, useEffect, useState } from "react";
import { onValue, ref, set, update } from "firebase/database";

export const AuthContext = createContext(null);

// Tracks Firebase login state, fetches users/{uid}/role, and provides login/logout helpers
export function AuthProvider({children}) {
    const [user, setUser] = useState(null);
    const [loading,setLoading] = useState(true);
    const [role, setRole] = useState(null);
    const [displayName, setDisplayName] = useState("");
    const [photoUrl, setPhotoUrl] = useState("");
    const [suspendedMsg,setSuspendedMsg] = useState("");

    const clearSuspendedMsg = () => {
        setSuspendedMsg("");
    }

    // Subscribe to Firebase auth changes and watch users/{uid} live for role or suspension updates
    useEffect(() => {
      let unsubProfile = null;

      const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        if (unsubProfile) {
          unsubProfile();
          unsubProfile = null;
        }

        if (!currentUser) {
          setRole(null);
          setDisplayName("");
          setPhotoUrl("");
          setUser(null);
          setLoading(false);
          return;
        }

        const address = ref(db, `users/${currentUser.uid}`);
        unsubProfile = onValue(
          address,
          async (snap) => {
            if (snap.exists()) {
              const profile = snap.val();
              if (profile?.suspended === true) {
                setSuspendedMsg("Your account has been suspended. Please contact your Admin to restore access.");
                setUser(null);
                setRole(null);
                setDisplayName("");
                setPhotoUrl("");
                await signOut(auth);
                setLoading(false);
                return;
              }
              setUser(currentUser);
              setRole(profile?.role || null);
              setDisplayName(profile?.displayName || "");
              setPhotoUrl(profile?.photoUrl || "");
            } else {
              setUser(currentUser);
              setRole(null);
              setDisplayName("");
              setPhotoUrl("");
            }
            setLoading(false);
          },
          () => {
            setUser(currentUser);
            setRole(null);
            setLoading(false);
          }
        );
      });

      return () => {
        unsubscribe();
        if (unsubProfile) unsubProfile();
      };
    }, []);

    const login = async (email, password) => {
        setSuspendedMsg("");
        try {
            return await signInWithEmailAndPassword(auth, email, password);
        } catch (err) {
            if (err?.code === "auth/user-disabled") {
                setSuspendedMsg("Your account has been suspended. Please contact your Admin to restore access.");
            }
            throw err;
        }
    };

    const logout = () => {
        return signOut(auth)
    }

    const resetPass = async (email) => {
       const res = await fetch("/api/reset-password", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({email})
       });
       const data = await res.json().catch(() => ({}));
       if(!res.ok){
        throw new Error(data.error || "Failed to send reset email.");
       }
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
    async function updateUserProfile({ displayName: nextName, photoUrl: nextPhoto }) {
        if (!auth.currentUser) return;
        const updates = {
            displayName: (nextName || "").trim(),
        };
        if (typeof nextPhoto === "string") {
            updates.photoUrl = nextPhoto;
        }
        await update(ref(db, `users/${auth.currentUser.uid}`), updates);
    }

    return (
        <AuthContext.Provider 
            value={{
                user,
                loading,
                login,
                logout,
                role,
                displayName,
                photoUrl,
                updateUserProfile,
                resetPass,
                register,
                changePassword,
                suspendedMsg,
                clearSuspendedMsg,
            }}>{children}
        </AuthContext.Provider>
    )
}

