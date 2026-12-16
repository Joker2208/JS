// Import useContext to read user/role/logout from AuthContext
import { useContext } from "react";
// Import Navigate for automatic redirects and Link for clickable navigation
import { Navigate, Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

// Home route path mapped to each Firebase user role
export const USER_ROUTES = {
        supervisor: "/supervisor",
        client: "/client",
        manager: "/manager",
        planner: "/planner",
        safety: "/safety"
    };

// Route guard: redirects logged-out users to /login and shows Access Denied on wrong role (D-011)
const ProtectedRoute = ({allowedRole, children}) => {
    // Read signed-in user, their DB role, and logout handler
    const {user, role, logout} = useContext(AuthContext)
    // Guard 1: If nobody is logged in, redirect to the login page
    if(!user) {
        return <Navigate to="/login" replace/>
    }

    // Look up the user's home route based on their Firebase role
    const myRole = USER_ROUTES[role];
    // Guard 2: User is signed in, but has no valid role entry in the database
    if(!myRole){
        return (<div>
            <h3>No Role Assigned</h3>
            <button onClick={logout}>Sign Out</button>
        </div>
    );
}

    // Guard 3: User has a valid role, but tried to open a different role's URL directly
    if(role !== allowedRole) {
       return (
         <div>
            <h3>Access Denied!!</h3>
            <p>You do not have permission to view this page.</p>
            {/* Link back to the portal that belongs to this user's actual role */}
            <Link to={myRole}> Go To My Role.</Link>
            <button onClick={logout}>Sign Out</button>
        </div>
       );
    } 
  // All guards passed: render the requested portal page
  return (
    children
  )
}

export default ProtectedRoute
