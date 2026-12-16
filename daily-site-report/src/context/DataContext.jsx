import { createContext , useEffect, useState } from "react";
import { useContext, useMemo } from "react";
import { get, ref, onValue } from "firebase/database";
import { db } from "../firebase";
import { AuthContext } from "./AuthContext";

// Create DataContext to share siteData, plannerNotes, loading, error, and refreshData
export const DataContext = createContext(null);

// Loads siteData, live supervisor updates, and planner notes for internal roles (blocked for client)
export function DataProvider({children}) {
    const [baseData, setBaseData] = useState(null);
    const [liveMessages, setLiveMessages] = useState([])
    const { user, role } = useContext(AuthContext);
    const [loading,setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [plannerNotes, setPlannerNotes] = useState([]);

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

    // Subscribe to liveUpdates and plannerNotes in real time so updates appear without any page/spinner reload
    useEffect(() => {
        // Security guard: do not attach live listeners when logged out or on Client role
        if (!user || !role || role === 'client' || role === 'superadmin') {
            return;
        }

        // Listener 1: keep reports/liveUpdates synced into liveMessages without touching loading state
        const unsubLive = onValue(ref(db, "reports/liveUpdates"), (snapshot) => {
            if (snapshot.exists()) {
                setLiveMessages(Object.values(snapshot.val()));
            } else {
                setLiveMessages([]);
            }
        });

        // Listener 2: keep reports/plannerNotes synced newest-first across Supervisor, Planner, and Manager
        const unsubNotes = onValue(ref(db, "reports/plannerNotes"), (snapshot) => {
            if (snapshot.exists()) {
                const list = Object.entries(snapshot.val()).map(([id, note]) => ({ id, ...note }));
                list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
                setPlannerNotes(list);
            } else {
                setPlannerNotes([]);
            }
        });

        // Detach both Firebase listeners on logout or unmount
        return () => {
            unsubLive();
            unsubNotes();
        };
    }, [user, role]);

    return (
        // Provide fetched data and helpers to all internal portal pages
        <DataContext.Provider value = {{data, loading, error, refreshData, plannerNotes}}>
            {children}
        </DataContext.Provider>
    );
}