import { Navigate } from "react-router-dom";
import RoleStatusScreen from "./RoleStatusScreen";
import { useSelector } from "react-redux";
import { logout } from "../utils/authActions";

// Home route path mapped to each Firebase user role
export const USER_ROUTES = {
        supervisor: "/supervisor",
        client: "/client",
        manager: "/manager",
        planner: "/planner",
        safety: "/safety",
        superadmin: "/superadmin"
    };

// Route guard: redirects logged-out users to /login and shows styled Access Denied on wrong role (D-011)
const ProtectedRoute = ({allowedRole, children}) => {
    const user = useSelector((state) => state.auth.user);
    const role = useSelector((state) => state.auth.role);
    // Guard 1: If nobody is logged in, redirect to the login page
    if(!user) {
        return <Navigate to="/login" replace/>
    }

    // Look up the user's home route based on their Firebase role
    const myRole = USER_ROUTES[role];
    // Guard 2: User is signed in, but has no valid role entry in the database
    if(!myRole){
        return (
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

    // Guard 3: User has a valid role, but tried to open a different role's URL directly
    if(role !== allowedRole) {
       return (
         <RoleStatusScreen
            tone="danger"
            badge="Restricted Portal"
            title="Access Denied"
            description={`You do not have permission to view the ${allowedRole} portal. Return to your assigned workspace or sign out to switch accounts.`}
            email={user.email}
            role={role}
            requestedRole={allowedRole}
            actionTo={myRole}
            actionLabel="Go To My Portal"
            onSignOut={logout}
         />
       );
    } 
  // All guards passed: render the requested portal page
  return (
    children
  )
}

export default ProtectedRoute
