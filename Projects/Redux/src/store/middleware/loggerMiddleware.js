import { addActivityLog, showToast } from "../slices/uiSlice";

// Prevents infinite loops when this middleware dispatches its own log/toast actions
const IGNORED_TYPES = new Set(["ui/addActivityLog", "ui/clearActivityLog", "ui/showToast", "ui/hideToast"]);

// Middleware runs between `dispatch(action)` and the reducer
export const loggerMiddleware = (storeAPI) => (next) => (action) => {
    // Skip thunk functions (only inspect plain action objects with a string `type`)
    if(!action || typeof action.type !== "string"){
        return next(action);
    }
    const start = performance.now();
    const prevState = storeAPI.getState();
    // Forwards the action to the next middleware or the reducer
    const result = next(action);
    const durationMs = Number((performance.now() - start).toFixed(2));
    const nextState = storeAPI.getState();
    // Labels async thunk lifecycle phases for the Activity Log styling
    const phase =   action.type.endsWith("/pending") ? "pending"
                    : action.type.endsWith("/fulfilled") ? "fulfilled"
                    : action.type.endsWith("/rejected") ? "rejected"
                    : "sync";

    if(!IGNORED_TYPES.has(action.type)){
        console.log(durationMs, prevState, nextState);
        storeAPI.dispatch(addActivityLog({
            id: Date.now(), 
            type: action.type, 
            durationMs, 
            timestamp: new Date().toLocaleTimeString(),
            phase,
        }))
        // Side effect: automatically show a toast when completed tasks are cleared
        if(action.type === "tasks/clearComplete"){
            storeAPI.dispatch(
                showToast({message: "Cleared Completed tasks", variant: "info"})
            )
        }
    }
    return result;
}
