// Import React's StrictMode helper to catch potential issues during development
import { StrictMode } from 'react'
// Import createRoot to mount the React app onto the HTML root element
import { createRoot } from 'react-dom/client'

// Import the top-level App component (contains all routes and portals)
import App from './App.jsx'
// Import global SCSS styles applied across the entire app
import "./styles/global.scss"
// Import DataProvider so all internal pages can access Firebase siteData and plannerNotes
import { DataProvider } from './context/DataContext.jsx'
// Import AuthProvider so every page knows the current signed-in user and role
import { AuthProvider } from './context/AuthContext.jsx'
// Import ThemeProvider to manage light/dark mode preference across the app
import { ThemeProvider } from './context/ThemeContext.jsx'
import {SiteProvider} from './context/SiteContext.jsx'

// Mount the app into <div id="root"> in index.html
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      {/* AuthProvider runs first so DataProvider can read the logged-in user and role */}
      <AuthProvider>
        <SiteProvider>
        <DataProvider>
          {/* App renders the router and role-protected portal pages */}
          <App />
        </DataProvider>
        </SiteProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
)
