import { combineReducers } from "@reduxjs/toolkit";
import tasksReducer from './tasksSlices';
import filterReducer from './filterSlice';
import uiReducer from './uiSlice';
import tasksApi from "../api/tasksApi";

// Merges all slice reducers into one; keys become `state.tasks`, `state.filters`, `state.ui`
const rootReducer = combineReducers({
    tasks: tasksReducer,
    filters: filterReducer,
    ui: uiReducer,
    [tasksApi.reducerPath]: tasksApi.reducer,
})

export default rootReducer;
