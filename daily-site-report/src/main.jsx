import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App.jsx'
import "./styles/global.scss"
import { DataProvider } from './context/DataContext.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

// App entry point: wraps App with AuthProvider (login/role) and DataProvider (site data)
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      < DataProvider>
        <App />
      </DataProvider>
    </AuthProvider>   
  </StrictMode>,
)
