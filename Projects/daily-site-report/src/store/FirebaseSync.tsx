import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "./hooks";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { onValue, ref, type DataSnapshot } from "firebase/database";
import { auth, db } from "../firebase";
import { clearAuthState, setAuthState, setSuspendedMsg } from "./authSlice";
import {
  resetSites,
  selectActiveSiteId,
  setAllSites,
  setAssignedMap,
  setLoadedUid,
} from "./siteSlice";
import {
  resetSiteData,
  setPublishedReport,
  setSafetyMeasures,
  setSafetyRequests,
  setSiteMedia,
  setSiteProgress,
  setSiteUpdates,
} from "./dataSlice";

const THEME_STORAGE_KEY = "dsr-theme";

function toSortedList(snap: DataSnapshot) {
  if (!snap.exists()) return [];
  const list = Object.entries(snap.val() as Record<string, any>).map(([id, val]) => ({ id, ...val }));
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// Headless component that syncs theme, Firebase Auth, sites, and live site data into Redux
export default function FirebaseSync() {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.theme.mode);
  const user = useAppSelector((state) => state.auth.user);
  const role = useAppSelector((state) => state.auth.role);
  const activeSiteId = useAppSelector(selectActiveSiteId);

  // 1. Keep <html data-theme> and localStorage synced with Redux theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }, [theme]);

  // 2. Sync Firebase Auth state and users/{uid} profile (role, displayName, photoUrl, suspension)
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!currentUser) {
        dispatch(clearAuthState());
        dispatch(resetSites());
        dispatch(resetSiteData());
        return;
      }

      // Store a plain serializable user object in Redux (avoid non-serializable Firebase User instance)
      const plainUser = {
        uid: currentUser.uid,
        email: currentUser.email || "",
      };

      const profileRef = ref(db, `users/${currentUser.uid}`);
      unsubProfile = onValue(
        profileRef,
        async (snap) => {
          if (snap.exists()) {
            const profile = snap.val();
            if (profile?.suspended === true) {
              dispatch(
                setSuspendedMsg(
                  "Your account has been suspended. Please contact your Admin to restore access."
                )
              );
              dispatch(clearAuthState());
              dispatch(resetSites());
              dispatch(resetSiteData());
              await signOut(auth);
              return;
            }
            dispatch(
              setAuthState({
                user: plainUser,
                role: profile?.role || null,
                displayName: profile?.displayName || "",
                photoUrl: profile?.photoUrl || "",
              })
            );
          } else {
            dispatch(
              setAuthState({
                user: plainUser,
                role: null,
                displayName: "",
                photoUrl: "",
              })
            );
          }
        },
        () => {
          dispatch(
            setAuthState({
              user: plainUser,
              role: null,
              displayName: "",
              photoUrl: "",
            })
          );
        }
      );
    });

    return () => {
      unsubscribe();
      if (unsubProfile) unsubProfile();
    };
  }, [dispatch]);

  // 3. Sync all sites and the user's assigned sites
  useEffect(() => {
    if (!user || !role) {
      return;
    }

    const unsubSites = onValue(ref(db, "sites"), (snap) => {
      if (snap.exists()) {
        const list = Object.entries(snap.val() as Record<string, any>).map(([id, val]) => ({ id, ...val }));
        list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        dispatch(setAllSites(list));
      } else {
        dispatch(setAllSites([]));
      }
      dispatch(setLoadedUid(user.uid));
    });

    const unsubAssigned = onValue(ref(db, `users/${user.uid}/assignedSites`), (snap) => {
      dispatch(setAssignedMap(snap.exists() ? snap.val() || {} : {}));
    });

    return () => {
      unsubSites();
      unsubAssigned();
    };
  }, [dispatch, user, role]);

  // 4. Sync real-time per-site collections for the active site
  useEffect(() => {
    if (!user || !role || role === "superadmin" || !activeSiteId) {
      dispatch(resetSiteData());
      return;
    }

    const isClient = role === "client";
    const unsubscribers: (() => void)[] = [];

    unsubscribers.push(
      onValue(ref(db, `siteContent/${activeSiteId}/updates`), (snap) => {
        const list = toSortedList(snap);
        dispatch(setSiteUpdates(isClient ? list.filter((item) => !item.sensitive) : list));
      })
    );

    unsubscribers.push(
      onValue(ref(db, `siteContent/${activeSiteId}/media`), (snap) => {
        const list = toSortedList(snap);
        dispatch(
          setSiteMedia(isClient ? list.filter((item) => item.managerApproved === true) : list)
        );
      })
    );

    unsubscribers.push(
      onValue(ref(db, `siteContent/${activeSiteId}/published`), (snap) => {
        dispatch(setPublishedReport(snap.exists() ? snap.val() : null));
      })
    );

    if (!isClient) {
      unsubscribers.push(
        onValue(ref(db, `siteContent/${activeSiteId}/safetyRequests`), (snap) => {
          dispatch(setSafetyRequests(toSortedList(snap)));
        })
      );
      unsubscribers.push(
        onValue(ref(db, `siteContent/${activeSiteId}/safetyMeasures`), (snap) => {
          dispatch(setSafetyMeasures(toSortedList(snap)));
        })
      );
      unsubscribers.push(
        onValue(ref(db, `siteContent/${activeSiteId}/progress`), (snap) => {
          dispatch(setSiteProgress(toSortedList(snap)));
        })
      );
    }

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [dispatch, user, role, activeSiteId]);

  return null;
}
