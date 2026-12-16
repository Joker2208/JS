import { useContext } from "react"
import {BrowserRouter , Route, Routes, Navigate} from "react-router-dom"
import LoginPage from "./pages/LoginPage"
import {AuthContext} from "./context/AuthContext"
import ProtectedRoute from "./components/ProtectedRoute"
import { USER_ROUTES } from "./components/ProtectedRoute"
import SupervisorPage from "./pages/SupervisorPage"
import LoadingCones from "./components/LoadingCones"
import SafetyPage from "./pages/SafetyPage"
import PlannerPage from "./pages/PlannerPage"
import ClientPage from "./pages/ClientPage"
import ManagerPage from "./pages/ManagerPage"


// Top-level router: waits for auth check, protects all 5 role portals, and redirects unknown paths
function App() {
  const { user, role, loading, logout} = useContext(AuthContext);

  if(loading === true) {
    return <LoadingCones fullPage />
  }

  let fallbackElement;
  if (!user) {
    fallbackElement = <Navigate to="/login" replace />;
  } else if (USER_ROUTES[role]) {
    fallbackElement = <Navigate to={USER_ROUTES[role]} replace />;
  } else {
    fallbackElement = (
      <div>
        <p>Email: {user.email}</p>
        <p>Role: No Role Assigned</p>
        <button onClick={logout}>Sign Out</button>
      </div>
    );
  }
  return ( 
  <BrowserRouter>
    <Routes>
      <Route path="/login" element={user ? <Navigate to={USER_ROUTES[role] || "/"} replace /> : <LoginPage />}/>
      <Route path="/supervisor" element={
      <ProtectedRoute allowedRole="supervisor">
      <SupervisorPage />
      </ProtectedRoute>
  }
/>

    <Route path="/safety" element={
        <ProtectedRoute allowedRole="safety">
            <SafetyPage />
        </ProtectedRoute>
      }
    />

    
      <Route path="/planner" element={
          <ProtectedRoute allowedRole="planner">
            <PlannerPage />
          </ProtectedRoute>
        }
      />


      <Route path="/manager" element={
          <ProtectedRoute allowedRole="manager">
            <ManagerPage />
          </ProtectedRoute>
        }
      />


      <Route path="/client" element={
          <ProtectedRoute allowedRole="client">
            <ClientPage />
          </ProtectedRoute>
        }
      />

    <Route path="*" element={fallbackElement} />
    </Routes>
  </BrowserRouter>
  )
}

export default App
