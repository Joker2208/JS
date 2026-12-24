// Import React's StrictMode helper to catch potential issues during development
import { StrictMode } from 'react'
// Import createRoot to mount the React app onto the HTML root element
import { createRoot } from 'react-dom/client'

// Import the top-level App component (contains all routes and portals)
import App from './App.jsx'
// Import global SCSS styles applied across the entire app
import "./styles/global.scss"
import { Provider } from 'react-redux'
import { store } from './store/store.js'
import FirebaseSync from './store/FirebaseSync.jsx'

// Mount the app into <div id="root"> in index.html
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store = {store}>
      <App />
      <FirebaseSync />
    </Provider>
    
  </StrictMode>,
)
