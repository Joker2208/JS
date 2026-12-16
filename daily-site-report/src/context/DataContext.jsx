import { createContext , useEffect, useState } from "react";
import { useContext } from "react";
import { get, ref } from "firebase/database";
import { db } from "../firebase";
import { AuthContext } from "./AuthContext";

export const DataContext = createContext(null);

// Loads siteData, live supervisor updates, and planner notes for internal roles (blocked for client)
export function DataProvider({children}) {
    const [data, setData] = useState(null);
    const { user, role } = useContext(AuthContext);
    const [loading,setLoading] =useState(false);
    const [error, setError] = useState(null);
    const [plannerNotes, setPlannerNotes] = useState([]);
    const [reloadKey, setReloadKey] = useState(0);

    // Increments reloadKey to re-run the fetch effect after new updates or approvals
    const refreshData = () => {
        setReloadKey((key) => key + 1);
    }

    useEffect(() => {
       async function loadSiteData() {
        if (!user || !role || role === 'client'){
            setData(null);
            setPlannerNotes([]);
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(null);
         try {
            const snap = await get(ref (db, "siteData"))
            if(snap.exists()) {
                const merged = { ...snap.val() };
                const liveSnap = await get(ref(db, "reports/liveUpdates"));
                if (liveSnap.exists()) {
                    const liveMessages = Object.values(liveSnap.val());
                    merged.messages = [...(merged.messages || []), ...liveMessages];
                }
                setData(merged);
            } else {
                setData(null);
            }
            const notesSnap = await get(ref(db, "reports/plannerNotes"));
            if (notesSnap.exists()) {
                const list = Object.entries(notesSnap.val()).map(([id, note]) => ({ id, ...note }));
                list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
                setPlannerNotes(list);
            } else {
                setPlannerNotes([]);
            }
        } catch (err) {
            setError(err.message);
        }
        setLoading(false);
       }
       loadSiteData()
    }, [user,role,reloadKey]);
    
    return (
        <DataContext.Provider value = {{data, loading, error, refreshData, plannerNotes}}>
            {children}
        </DataContext.Provider>
    );
}