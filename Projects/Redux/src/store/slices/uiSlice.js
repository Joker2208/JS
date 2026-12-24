import { createSlice } from "@reduxjs/toolkit";

const uiSlice = createSlice({
    name: "ui",
    initialState: {
        theme: "light",
        toast: null,
        activityLog: []
    },
    reducers: {
        toggleTheme: (state) => {
            state.theme = state.theme === "light" ? "dark" : "light";
        },
        // Sets the popup toast object `{ message, variant }`
        showToast: (state, action) => {
            state.toast = action.payload;
        },
        hideToast: (state) => {
            state.toast = null;
        },
        // Prepends newest action and caps the log at 25 items (no `return` with `.pop()`)
        addActivityLog: (state, action) => {
            state.activityLog.unshift(action.payload);
            if(state.activityLog.length > 25){
                state.activityLog.pop()
            }
        },
        clearActivityLog: (state) => {
            state.activityLog = [];
        }
    }
})

export const { toggleTheme, showToast, hideToast, addActivityLog, clearActivityLog } = uiSlice.actions;
export default uiSlice.reducer;
