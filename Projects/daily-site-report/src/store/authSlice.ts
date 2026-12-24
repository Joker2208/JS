import {createSlice} from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit';
import type { AuthUser } from '../types/models';
import type { UserRole } from '../types/models';

export interface AuthState {
    user: AuthUser | null,
    loading: boolean,
    role: UserRole | null,
    displayName: string,
    photoUrl: string,
    suspendedMsg: string
}

const initialState: AuthState = {
    user: null,
    loading: true,
    role: null,
    displayName: "",
    photoUrl: "",
    suspendedMsg: ""
}

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        setAuthState: (
            state, 
            action: PayloadAction<{
                user: AuthUser | null;
                role: UserRole | null;
                displayName?: string;
                photoUrl?: string;
            }>
        ) => {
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
        setSuspendedMsg:(state, action: PayloadAction<string>) => {
            state.suspendedMsg = action.payload || "";
        },

        clearSuspendedMsg: (state) => {
            state.suspendedMsg = "";
        },
        setProfileFields: (state, action: PayloadAction<{displayName?: string; photoUrl?: string}>) => {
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
