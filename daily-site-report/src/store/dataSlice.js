import { createSlice } from "@reduxjs/toolkit";

const dataSlice = createSlice({
    name: "data",
    initialState: {
        siteUpdates: [],
        safetyRequests: [],
        safetyMeasures: [],
        siteMedia: [],
        publishedReport: null,
        siteProgress: []
    },
    reducers: {
        setSiteUpdates : (state, action) => {
            state.siteUpdates = action.payload;
        },
        setSafetyRequests: (state, action) => {
            state.safetyRequests = action.payload;
        },
        setSafetyMeasures: (state, action) => {
            state.safetyMeasures = action.payload;
        },
        setSiteMedia: (state, action) => {
            state.siteMedia = action.payload;
        },
        setPublishedReport: (state, action) => {
            state.publishedReport = action.payload;
        },
        setSiteProgress: (state, action) => {
            state.siteProgress = action.payload;
        },
        resetSiteData: (state) => {
            state.siteUpdates = [];
            state.safetyRequests = [];
            state.safetyMeasures = [];
            state.siteMedia = [];
            state.publishedReport = null;
            state.siteProgress = [];
        }
    }
})

export const {setPublishedReport, setSafetyMeasures, setSafetyRequests, setSiteMedia, setSiteProgress, setSiteUpdates, resetSiteData} = dataSlice.actions;
export default dataSlice.reducer;