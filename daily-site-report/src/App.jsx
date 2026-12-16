// Import useContext to read auth state from AuthContext
import { useContext } from "react"
// Import React Router components for client-side navigation between role portals
import {BrowserRouter , Route, Routes, Navigate} from "react-router-dom"
// Import login page and auth context
import LoginPage from "./pages/LoginPage"
import {AuthContext} from "./context/AuthContext"
// Import ProtectedRoute wrapper and role-to-URL lookup map
import ProtectedRoute from "./components/ProtectedRoute"
import { USER_ROUTES } from "./components/ProtectedRoute"
// Import all 5 role portal pages and the full-page loading animation
import SupervisorPage from "./pages/SupervisorPage"
import LoadingCones from "./components/LoadingCones"
import RoleStatusScreen from "./components/RoleStatusScreen"
import SafetyPage from "./pages/SafetyPage"
import PlannerPage from "./pages/PlannerPage"
import ClientPage from "./pages/ClientPage"
import ManagerPage from "./pages/ManagerPage"
import SuperAdminPage from "./pages/SuperAdminPage"
import ResetPasswordPage from "./pages/ResetPasswordPage"

// Top-level router: waits for auth check, protects all 5 role portals, and redirects unknown paths
function App() {
  // Read current user, role, auth loading state, and logout action from AuthContext
  const { user, role, loading, logout} = useContext(AuthContext);

  // While Firebase is checking the session on startup, show full-page loading cones
  if(loading === true) {
    return <LoadingCones fullPage />
  }

  // Decide where unknown URLs ("*") or "/" should send the user
  let fallbackElement;
  if (!user) {
    // Signed-out users always go to /login
    fallbackElement = <Navigate to="/login" replace />;
  } else if (USER_ROUTES[role]) {
    // Signed-in users with a valid role go straight to their own portal
    fallbackElement = <Navigate to={USER_ROUTES[role]} replace />;
  } else {
    // Signed-in user whose UID has no role assigned in Realtime Database
    fallbackElement = (
      <RoleStatusScreen
        tone="warning"
        badge="Account Setup"
        title="No Role Assigned"
        description="Your account does not have an active site role yet. Ask the Site Admin to assign your role or sign out below."
        email={user.email}
        role={role}
        onSignOut={logout}
      />
    );
  }
  return ( 
  <BrowserRouter>
    <Routes>
      {/* Login route: if already signed in, redirect away from /login to their portal */}
      <Route path="/login" element={user ? <Navigate to={USER_ROUTES[role] || "/"} replace /> : <LoginPage />}/>

      <Route path="/reset-password" element={<ResetPasswordPage />} />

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

      <Route path="/superadmin" element={
          <ProtectedRoute allowedRole="superadmin">
            <SuperAdminPage />
          </ProtectedRoute>
        }
      />

    {/* Catch-all route for "/", invalid URLs, or typos */}
    <Route path="*" element={fallbackElement} />
    </Routes>
  </BrowserRouter>
  )
}

export default App
