import { createSlice } from "@reduxjs/toolkit";

// Defined outside `createSlice` so `resetFilters` can reuse it
const initialState = {
    search: "",
    status: "all",
    priority: "all"
};

const filter = createSlice({
    name: "filter",
    initialState,
    reducers: {
        setSearchQuery: (state, action) => {
            state.search = action.payload;
        },
        setStatusFilter: (state, action) => {
            state.status = action.payload;
        },
        setPriorityFilter: (state, action) => {
            state.priority = action.payload;
        },
        // Returning a value in Immer replaces the whole slice state back to defaults
        resetFilters: () => initialState
    }
})

export const { setSearchQuery, setStatusFilter, setPriorityFilter, resetFilters} = filter.actions;
export default filter.reducer;
