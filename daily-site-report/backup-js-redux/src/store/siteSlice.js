import { createSlice, createSelector } from "@reduxjs/toolkit";

const STORAGE_KEY = "dsr-active-site";

function getSavedSiteId() {
    try {
        return window.localStorage.getItem(STORAGE_KEY) || "";
    } catch {
       return ""; 
    }
}

const siteSlice = createSlice({
    name: "sites",
    initialState: {
        allSites: [],
        assignedMap: {},
        loadedUid: "",
        selectedSiteId: getSavedSiteId()
    },
    reducers: {
        setAllSites: (state, action) => {
            state.allSites = action.payload;
        },
        setAssignedMap: (state, action) => {
            state.assignedMap = action.payload;
        },
        setLoadedUid: (state, action) => {
            state.loadedUid = action.payload;
        },
        setActiveSiteId: (state, action) => {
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

export const selectAllSites = (state) => {
    return state.sites.allSites;
}

export const selectSitesLoading = (state) => {
    return Boolean(
        state.auth.user &&
        state.auth.role &&
        state.sites.loadedUid !== state.auth.user.uid
    );
}

export const selectAccessibleSites = createSelector(
    [
        (state) => state.auth.user,
        (state) => state.auth.role,
        selectAllSites,
        (state) => state.sites.assignedMap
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
        (state) => state.sites.selectedSiteId
    ],
    (accessibleSites, selectedSiteId) => {
        if (!accessibleSites.length) return null;
        return accessibleSites.find((s) => s.id === selectedSiteId) || accessibleSites[0];
    }
)

export const selectActiveSiteId = (state) => {
    return selectActiveSite(state)?.id || "";
}

export default siteSlice.reducer;