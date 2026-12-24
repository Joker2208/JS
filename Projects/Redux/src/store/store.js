import { configureStore } from "@reduxjs/toolkit";
import rootReducer from "./slices/rootReducer";
import { loggerMiddleware } from "./middleware/loggerMiddleware";
import tasksApi from "./api/tasksApi";

// Creates the single Redux store with default thunk + DevTools + our custom middleware
export const store = configureStore({
    reducer: rootReducer,
    // Always use `getDefaultMiddleware().concat(...)` so thunk middleware stays enabled
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(loggerMiddleware, tasksApi.middleware)
});
