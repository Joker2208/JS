// Import React context, state, and effect hooks
import { createContext , useEffect, useState } from "react";
import { useContext } from "react";
// Import Realtime Database read functions and shared db connection
import { get, ref } from "firebase/database";
import { db } from "../firebase";
// Import AuthContext so we know who is logged in before reading database paths
import { AuthContext } from "./AuthContext";

// Create DataContext to share siteData, plannerNotes, loading, error, and refreshData
export const DataContext = createContext(null);

// Loads siteData, live supervisor updates, and planner notes for internal roles (blocked for client)
export function DataProvider({children}) {
    // Holds the merged raw datasets (messages, transcripts, photos, attendance, schedule, reportTemplate)
    const [data, setData] = useState(null);
    // Read current user and role from AuthContext
    const { user, role } = useContext(AuthContext);
    // Tracks whether database fetching is currently running
    const [loading,setLoading] = useState(false);
    // Stores any Firebase read error message to display in the UI
    const [error, setError] = useState(null);
    // Stores planner notes from reports/plannerNotes sorted newest-first
    const [plannerNotes, setPlannerNotes] = useState([]);
    // Counter bumped by refreshData() to trigger a fresh fetch after updates or approvals
    const [reloadKey, setReloadKey] = useState(0);

    // Increments reloadKey so the useEffect below re-runs and pulls the latest database values
    const refreshData = () => {
        setReloadKey((key) => key + 1);
    }

    // Fetch internal site data whenever user, role, or reloadKey changes
    useEffect(() => {
       async function loadSiteData() {
        // Security & scope guard: signed-out users and clients cannot read raw internal siteData
        if (!user || !role || role === 'client'){
            setData(null);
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
                // Clone siteData so we can append live supervisor updates without mutating snapshot directly
                const merged = { ...snap.val() };
                // Also check reports/liveUpdates for new messages submitted via SupervisorPage
                const liveSnap = await get(ref(db, "reports/liveUpdates"));
                if (liveSnap.exists()) {
                    // Convert object map { pushId: msgObj } into an array and append to messages
                    const liveMessages = Object.values(liveSnap.val());
                    merged.messages = [...(merged.messages || []), ...liveMessages];
                }
                setData(merged);
            } else {
                // No siteData found in Firebase
                setData(null);
            }
            // Fetch Planner notes stored under reports/plannerNotes
            const notesSnap = await get(ref(db, "reports/plannerNotes"));
            if (notesSnap.exists()) {
                // Convert { noteId: noteData } map into array items that include each note's Firebase key as `id`
                const list = Object.entries(notesSnap.val()).map(([id, note]) => ({ id, ...note }));
                // Sort notes newest-first by creation timestamp
                list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
                setPlannerNotes(list);
            } else {
                // No planner notes saved yet
                setPlannerNotes([]);
            }
        } catch (err) {
            // Save error message so pages can display it instead of crashing
            setError(err.message);
        }
        // Finished fetching
        setLoading(false);
       }
       // Run the async loader inside useEffect
       loadSiteData()
    }, [user,role,reloadKey]);
    
    return (
        // Provide fetched data and helpers to all internal portal pages
        <DataContext.Provider value = {{data, loading, error, refreshData, plannerNotes}}>
            {children}
        </DataContext.Provider>
    );
}