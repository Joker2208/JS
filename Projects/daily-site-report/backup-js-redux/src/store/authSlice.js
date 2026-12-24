import {createSlice} from '@reduxjs/toolkit'

const authSlice = createSlice({
    name: "auth",
    initialState: {
        user: null,
        loading: true,
        role: null,
        displayName: "",
        photoUrl: "",
        suspendedMsg: ""
    },
    reducers: {
        setAuthState: (state, action) => {
            state.user = action.payload.user || null;
            state.role = action.payload.role || null;
            state.displayName = action.payload.displayName || "";
            state.photoUrl = action.payload.photoUrl || "";
            state.loading = false;
        },
        clearAuthState: (state) => {
            state.user = null;
            state.role = null;
            state.displayName = "";
            state.photoUrl = "";
            state.loading = false
        },
        setSuspendedMsg: (state, action) => {
            state.suspendedMsg = action.payload || "";
        },
        clearSuspendedMsg: (state) => {
            state.suspendedMsg = "";
        },
        setProfileFields: (state, action) => {
            if(action.payload.displayName !== undefined) {
                state.displayName = action.payload.displayName;
            }
            if(action.payload.photoUrl !== undefined){
                state.photoUrl = action.payload.photoUrl;
            }
        }

    }
})

export const {setAuthState, clearAuthState, setSuspendedMsg, clearSuspendedMsg, setProfileFields} = authSlice.actions;
export default authSlice.reducer;
