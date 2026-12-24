// Import lazy, Suspense for code-splitting 
import { lazy, ReactNode, Suspense } from "react"
// Import React Router components for client-side navigation between role portals
import {BrowserRouter , Route, Routes, Navigate} from "react-router-dom"
import ProtectedRoute, { USER_ROUTES } from "./features/auth/ProtectedRoute"
import LoadingCones from "./components/common/LoadingCones"
import RoleStatusScreen from "./components/common/RoleStatusScreen"
import { useAppSelector } from "./store/hooks"
import { logout } from "./features/auth/authActions"

// Lazy-load page bundles so mobile clients only download the portal they open
const LoginPage = lazy(() => import("./features/auth/LoginPage"))
const ResetPasswordPage = lazy(() => import("./features/auth/ResetPasswordPage"))
const SupervisorPage = lazy(() => import("./pages/SupervisorPage"))
const SafetyPage = lazy(() => import("./pages/SafetyPage"))
const PlannerPage = lazy(() => import("./pages/PlannerPage"))
const ManagerPage = lazy(() => import("./pages/ManagerPage"))
const ClientPage = lazy(() => import("./pages/ClientPage"))
const SuperAdminPage = lazy(() => import("./pages/SuperAdminPage"))

// Top-level router: waits for auth check, protects all 5 role portals, and redirects unknown paths
function App() {
  // Read current user, role, auth loading state, and logout action from AuthContext
  const user = useAppSelector((state) => state.auth.user);
  const role = useAppSelector((state) => state.auth.role);
  const loading = useAppSelector((state) => state.auth.loading);

  // While Firebase is checking the session on startup, show full-page loading cones
  if(loading === true) {
    return <LoadingCones fullPage />
  }

  // Decide where unknown URLs ("*") or "/" should send the user
  let fallbackElement: ReactNode;
  if (!user) {
    // Signed-out users always go to /login
    fallbackElement = <Navigate to="/login" replace />;
  } else if (role !== null && USER_ROUTES[role]) {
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
    <Suspense fallback={<LoadingCones fullPage />}>
    <Routes>
      {/* Login route: if already signed in, redirect away from /login to their portal */}
      <Route path="/login" element={user ? <Navigate to={(role !== null && USER_ROUTES[role]) || "/"} replace /> : <LoginPage />}/>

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
    </Suspense>
  </BrowserRouter>
  )
}

export default App
