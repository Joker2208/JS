import { useContext, useEffect, useMemo, useState } from "react";
import { onValue, ref } from "firebase/database";
import { db } from "../firebase";
import { AuthContext } from "./AuthContext";
import { SiteContext } from "./siteContext";

const STORAGE_KEY = "dsr-active-site";

// Syncs all project sites and the current user's assigned sites in real time
export function SiteProvider({ children }) {
  const { user, role } = useContext(AuthContext);
  const [allSites, setAllSites] = useState([]);
  const [assignedMap, setAssignedMap] = useState({});
  const [sitesLoading, setSitesLoading] = useState(true);
  const [selectedSiteId, setSelectedSiteId] = useState(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });

  useEffect(() => {
    if (!user || !role) {
      setAllSites([]);
      setAssignedMap({});
      setSitesLoading(false);
      return;
    }

    setSitesLoading(true);

    const unsubSites = onValue(ref(db, "sites"), (snap) => {
      if (snap.exists()) {
        const list = Object.entries(snap.val()).map(([id, val]) => ({ id, ...val }));
        list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        setAllSites(list);
      } else {
        setAllSites([]);
      }
      setSitesLoading(false);
    });

    const unsubAssigned = onValue(ref(db, `users/${user.uid}/assignedSites`), (snap) => {
      setAssignedMap(snap.exists() ? snap.val() || {} : {});
    });

    return () => {
      unsubSites();
      unsubAssigned();
    };
  }, [user, role]);

  // Superadmin sees all sites; contractors and clients see only their assigned sites
  const accessibleSites = useMemo(() => {
    if (role === "superadmin") return allSites;
    return allSites.filter((site) => assignedMap[site.id] === true);
  }, [allSites, assignedMap, role]);

  const activeSite = useMemo(() => {
    if (!accessibleSites.length) return null;
    return accessibleSites.find((s) => s.id === selectedSiteId) || accessibleSites[0];
  }, [accessibleSites, selectedSiteId]);

  const activeSiteId = activeSite?.id || "";

  const setActiveSiteId = (siteId) => {
    setSelectedSiteId(siteId);
    try {
      window.localStorage.setItem(STORAGE_KEY, siteId);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <SiteContext.Provider
      value={{ allSites, accessibleSites, activeSite, activeSiteId, setActiveSiteId, sitesLoading }}
    >
      {children}
    </SiteContext.Provider>
  );
}
