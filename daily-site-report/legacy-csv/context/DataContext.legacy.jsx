import { createContext , useEffect, useState } from "react";
import { useContext, useMemo } from "react";
import { get, ref, onValue } from "firebase/database";
import { db } from "../firebase";
import { AuthContext } from "./AuthContext";
import { SiteContext } from "./siteContext";

// Create DataContext to share siteData, plannerNotes, loading, error, and refreshData
export const DataContext = createContext(null);

function toSortedList(snap) {
  if (!snap.exists()) return [];
  const list = Object.entries(snap.val()).map(([id, val]) => ({ id, ...val }));
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}
// Loads siteData, live supervisor updates, and planner notes for internal roles (blocked for client)
export function DataProvider({children}) {
    const [baseData, setBaseData] = useState(null);
    const [liveMessages, setLiveMessages] = useState([])
    const {activeSiteId} = useContext(SiteContext);
    const { user, role } = useContext(AuthContext);
    const [loading,setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [plannerNotes, setPlannerNotes] = useState([]);
    const [siteUpdates, setSiteUpdates] = useState([]);
    const [safetyRequests, setSafetyRequests] = useState([]);
    const [safetyMeasures, setSafetyMeasures] = useState([]);
    const [siteMedia, setSiteMedia] = useState([]);
    const [publishedReport, setPublishedReport] = useState(null);
    const [siteProgress, setSiteProgress] = useState([]);

    const data = useMemo(() => {
       if(baseData === null) {
        return null
       } else {
         return {
                ...baseData,
                messages: [...(baseData.messages || []), ...liveMessages]
            };
       }       
    },[baseData, liveMessages]);

    const refreshData = () => {

    }
    // Fetch internal site data whenever user, role changes
    useEffect(() => {
       async function loadSiteData() {
        // Security & scope guard: signed-out users and clients cannot read raw internal siteData
        if (!user || !role || role === 'client' || role === 'superadmin'){
            setBaseData(null);
            setLiveMessages([]);
            setPlannerNotes([]);
            setLoading(false);
            return;
        }
        // Start loading and clear any previous error
        setLoading(true);
        setError(null);
         try {
            // Read the base CSV datasets stored under siteData in Firebase
            const snap = await get(ref (db, "siteData"))
            if(snap.exists()) {
               setBaseData(snap.val())
            } else {
                setBaseData(null)
            }
        } catch (err) {
            setError(err.message);
        }
        setLoading(false);
       }
       loadSiteData()
    }, [user,role]);

    // Subscribe to liveUpdates in real time for legacy rule extraction until portals migrate fully
    useEffect(() => {
        if (!user || !role || role === "client" || role === "superadmin") {
            return;
        }

        const unsubLive = onValue(ref(db, "reports/liveUpdates"), (snapshot) => {
            if (snapshot.exists()) {
                setLiveMessages(Object.values(snapshot.val()));
            } else {
                setLiveMessages([]);
            }
        });

        return () => {
            unsubLive();
        };
    }, [user, role]);

    // Subscribe to per-site real-time collections (updates, media, published report, planner notes, safety)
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
                onValue(ref(db, `siteContent/${activeSiteId}/plannerNotes`), (snap) => {
                    setPlannerNotes(toSortedList(snap));
                })
            );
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
                onValue(ref(db,`siteContent/${activeSiteId}/progress`), (snap) => setSiteProgress(toSortedList(snap)))
             )
        }

        return () => {
            unsubscribers.forEach((unsub) => unsub());
        };
    }, [user, role, activeSiteId]);

    const hasSite = Boolean(user && role && role !== "superadmin" && activeSiteId);

    return (
        // Provide fetched data and real-time per-site feeds to portal pages
        <DataContext.Provider
            value={{
                data,
                loading,
                error,
                refreshData,
                plannerNotes: hasSite && role !== "client" ? plannerNotes : [],
                siteUpdates: hasSite ? siteUpdates : [],
                safetyRequests: hasSite && role !== "client" ? safetyRequests : [],
                safetyMeasures: hasSite && role !== "client" ? safetyMeasures : [],
                siteMedia: hasSite ? siteMedia : [],
                publishedReport: hasSite ? publishedReport : null,
                siteProgress: hasSite && role !== "client" ? siteProgress : []
            }}
        >
            {children}
        </DataContext.Provider>
    );
}