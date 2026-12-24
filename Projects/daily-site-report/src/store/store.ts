import { configureStore } from "@reduxjs/toolkit";
import themeReducer from "./themeSlice";
import dataReducer from "./dataSlice";
import siteReducer from "./siteSlice";
import authReducer from "./authSlice";

export const store = configureStore({
  reducer: {
    theme: themeReducer,
    auth: authReducer,
    sites: siteReducer,
    data: dataReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
