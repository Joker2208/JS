import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword } from "firebase/auth";
import { ref, set, update } from "firebase/database";
import { auth, db } from "../../firebase";
import { store } from "../../store/store";
import { clearSuspendedMsg, setSuspendedMsg } from "../../store/authSlice";

export async function login(email: string, password: string) {
  store.dispatch(clearSuspendedMsg());
  try {
    return await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    const code = (err as {code?: string} | null)?. code;
    if (code === "auth/user-disabled") {
      store.dispatch(
        setSuspendedMsg(
          "Your account has been suspended. Please contact your Admin to restore access."
        )
      );
    }
    throw err;
  }
}

export function logout() {
  return signOut(auth);
}

export async function resetPass(email: string) {
  const res = await fetch("/api/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to send reset email.");
  }
}

export async function register(email: string, password: string) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await set(ref(db, "users/" + cred.user.uid), {
    email: cred.user.email,
    role: null,
    createdAt: Date.now(),
  });
  return cred;
}

export async function changePassword(currentPass: string, newPass: string) {
  if(!auth.currentUser?.email){
    throw new Error("Not Signed In")
  }
  const cred = EmailAuthProvider.credential(auth.currentUser.email, currentPass);
  await reauthenticateWithCredential(auth.currentUser, cred);
  await updatePassword(auth.currentUser, newPass);
}

export async function updateUserProfile({ displayName: nextName, photoUrl: nextPhoto } : {displayName: string; photoUrl?: string }) {
  if (!auth.currentUser) return;
  const updates: { displayName: string; photoUrl?: string } = {
  displayName: (nextName || "").trim(),
  };
  if (typeof nextPhoto === "string") {
    updates.photoUrl = nextPhoto;
  }
  await update(ref(db, `users/${auth.currentUser.uid}`), updates);
}
