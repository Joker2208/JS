import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { PublishedReport } from "../types/models";
import type { SafetyMeasure } from "../types/models";
import type { SafetyRequest } from "../types/models";
import type { SiteMedia } from "../types/models";
import type { SiteProgress } from "../types/models";
import type { SiteUpdate } from "../types/models";

export interface DataState {
    siteUpdates: SiteUpdate[],
    safetyRequests: SafetyRequest[],
    safetyMeasures: SafetyMeasure[],
    siteMedia: SiteMedia[],
    publishedReport: PublishedReport | null,
    siteProgress: SiteProgress[]
}

const initialState: DataState = {
    siteUpdates: [],
        safetyRequests: [],
        safetyMeasures: [],
        siteMedia: [],
        publishedReport: null,
        siteProgress: []
}
const dataSlice = createSlice({
    name: "data",
    initialState,
    reducers: {
        setSiteUpdates : (state, action: PayloadAction<SiteUpdate[]>) => {
            state.siteUpdates = action.payload;
        },
        setSafetyRequests: (state, action: PayloadAction<SafetyRequest[]>) => {
            state.safetyRequests = action.payload;
        },
        setSafetyMeasures: (state, action: PayloadAction<SafetyMeasure[]>) => {
            state.safetyMeasures = action.payload;
        },
        setSiteMedia: (state, action: PayloadAction<SiteMedia[]>) => {
            state.siteMedia = action.payload;
        },
        setPublishedReport: (state, action: PayloadAction<PublishedReport | null>) => {
            state.publishedReport = action.payload;
        },
        setSiteProgress: (state, action: PayloadAction<SiteProgress[]>) => {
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