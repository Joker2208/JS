import { createSlice, createSelector } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { Site } from "../types/models";
import type { AuthState } from "./authSlice";

const STORAGE_KEY = "dsr-active-site";

function getSavedSiteId() : string {
    try {
        return window.localStorage.getItem(STORAGE_KEY) || "";
    } catch {
       return ""; 
    }
}

export interface SiteState {
    allSites: Site[],
    assignedMap: Record<string, boolean>,
    loadedUid: string,
    selectedSiteId: string
}

const initialState: SiteState = {
    allSites: [],
    assignedMap: {},
    loadedUid: "",
    selectedSiteId: getSavedSiteId()
}

const siteSlice = createSlice({
    name: "sites",
    initialState,
    reducers: {
        setAllSites: (state, action: PayloadAction<Site[]>) => {
            state.allSites = action.payload;
        },
        setAssignedMap: (state, action: PayloadAction<Record<string,boolean>>) => {
            state.assignedMap = action.payload;
        },
        setLoadedUid: (state, action:PayloadAction<string>) => {
            state.loadedUid = action.payload;
        },
        setActiveSiteId: (state, action: PayloadAction<string>) => {
            state.selectedSiteId = action.payload;
            try {
                 window.localStorage.setItem(STORAGE_KEY, action.payload)
            } catch  {
                //
            }
        },
        resetSites: (state) => {
            state.allSites = [];
            state.assignedMap = {};
            state.loadedUid = "";
        }
    }
})
export const {setAllSites, setAssignedMap, setLoadedUid, setActiveSiteId, resetSites} = siteSlice.actions;

type RootLikeState = { auth: AuthState, sites: SiteState };

export const selectAllSites = (state: RootLikeState) => {
    return state.sites.allSites;
}

export const selectSitesLoading = (state: RootLikeState) => {
    return Boolean(
        state.auth.user &&
        state.auth.role &&
        state.sites.loadedUid !== state.auth.user.uid
    );
}

export const selectAccessibleSites = createSelector(
    [
        (state: RootLikeState) => state.auth.user,
        (state: RootLikeState) => state.auth.role,
        selectAllSites,
        (state: RootLikeState) => state.sites.assignedMap
    ],
    (user, role, allSites, assignedMap) => {
        if(!user || !role){
            return [];
        }
        if(role === 'superadmin'){
            return allSites;
        }
        return allSites.filter((site) => assignedMap[site.id] === true);
    }
    
)

export const selectActiveSite = createSelector(
    [
        selectAccessibleSites,
        (state: RootLikeState) => state.sites.selectedSiteId
    ],
    (accessibleSites, selectedSiteId) => {
        if (!accessibleSites.length) return null;
        return accessibleSites.find((s) => s.id === selectedSiteId) || accessibleSites[0];
    }
)

export const selectActiveSiteId = (state: RootLikeState) => {
    return selectActiveSite(state)?.id || "";
}

export default siteSlice.reducer;