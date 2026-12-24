import {createSlice} from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

export type ThemeMode = "light" | "dark";
export interface ThemeState {
  mode: ThemeMode;
}

const STORAGE_KEY = "dsr-theme";
function getInitialTheme (): ThemeMode {
    if (typeof window === "undefined") return "light";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

const themeSlice = createSlice({
    name: "theme",
    initialState: {mode: getInitialTheme()},
    reducers: {
      toggleTheme: (state) => {
        state.mode = state.mode === "dark" ? "light" : "dark";
      },
      setTheme: (state, action:
      PayloadAction<ThemeMode>) => {
        state.mode = action.payload
      }
    }
  });

  export const {toggleTheme, setTheme} = themeSlice.actions;
  export default themeSlice.reducer;