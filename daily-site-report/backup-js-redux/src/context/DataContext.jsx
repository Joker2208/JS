import { createContext, useContext, useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { db } from "../firebase";
import { AuthContext } from "./AuthContext";
import { SiteContext } from "./siteContext";

export const DataContext = createContext(null);

function toSortedList(snap) {
  if (!snap.exists()) return [];
  const list = Object.entries(snap.val()).map(([id, val]) => ({ id, ...val }));
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// Subscribes to real-time per-site collections for the active site
export function DataProvider({ children }) {
  const { activeSiteId } = useContext(SiteContext);
  const { user, role } = useContext(AuthContext);

  const [siteUpdates, setSiteUpdates] = useState([]);
  const [safetyRequests, setSafetyRequests] = useState([]);
  const [safetyMeasures, setSafetyMeasures] = useState([]);
  const [siteMedia, setSiteMedia] = useState([]);
  const [publishedReport, setPublishedReport] = useState(null);
  const [siteProgress, setSiteProgress] = useState([]);

  useEffect(() => {
    if (!user || !role || role === "superadmin" || !activeSiteId) {
      return;
    }

    const isClient = role === "client";
    const unsubscribers = [];

    // 1. Live site updates (exclude sensitive internal updates for clients)
    unsubscribers.push(
      onValue(ref(db, `siteContent/${activeSiteId}/updates`), (snap) => {
        const list = toSortedList(snap);
        setSiteUpdates(isClient ? list.filter((item) => !item.sensitive) : list);
      })
    );

    // 2. Uploaded images & files (clients see only Manager-approved items)
    unsubscribers.push(
      onValue(ref(db, `siteContent/${activeSiteId}/media`), (snap) => {
        const list = toSortedList(snap);
        setSiteMedia(isClient ? list.filter((item) => item.managerApproved === true) : list);
      })
    );

    // 3. Published daily report for this site
    unsubscribers.push(
      onValue(ref(db, `siteContent/${activeSiteId}/published`), (snap) => {
        setPublishedReport(snap.exists() ? snap.val() : null);
      })
    );

    // 4. Internal-only collections (blocked for clients)
    if (!isClient) {
      unsubscribers.push(
        onValue(ref(db, `siteContent/${activeSiteId}/safetyRequests`), (snap) => {
          setSafetyRequests(toSortedList(snap));
        })
      );
      unsubscribers.push(
        onValue(ref(db, `siteContent/${activeSiteId}/safetyMeasures`), (snap) => {
          setSafetyMeasures(toSortedList(snap));
        })
      );
      unsubscribers.push(
        onValue(ref(db, `siteContent/${activeSiteId}/progress`), (snap) => {
          setSiteProgress(toSortedList(snap));
        })
      );
    }

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [user, role, activeSiteId]);

  const hasSite = Boolean(user && role && role !== "superadmin" && activeSiteId);

  return (
    <DataContext.Provider
      value={{
        siteUpdates: hasSite ? siteUpdates : [],
        safetyRequests: hasSite && role !== "client" ? safetyRequests : [],
        safetyMeasures: hasSite && role !== "client" ? safetyMeasures : [],
        siteMedia: hasSite ? siteMedia : [],
        publishedReport: hasSite ? publishedReport : null,
        siteProgress: hasSite && role !== "client" ? siteProgress : [],
      }}
    >
      {children}
    </DataContext.Provider>
  );
}
