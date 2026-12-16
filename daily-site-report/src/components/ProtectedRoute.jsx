import { useContext } from "react";
import { Navigate, Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

// Home route path for each Firebase user role
export const USER_ROUTES = {
        supervisor: "/supervisor",
        client: "/client",
        manager: "/manager",
        planner: "/planner",
        safety: "/safety"
    };

// Route guard: redirects logged-out users to /login and shows Access Denied on wrong role (D-011)
const ProtectedRoute = ({allowedRole, children}) => {
    const {user, role, logout} = useContext(AuthContext)
    if(!user) {
        return <Navigate to="/login" replace/>
    }

    const myRole = USER_ROUTES[role];
    if(!myRole){
        return (<div>
            <h3>No Role Assigned</h3>
            <button onClick={logout}>Sign Out</button>
        </div>
    );
}

    if(role !== allowedRole) {
       return (
         <div>
            <h3>Access Denied!!</h3>
            <p>You do not have permission to view this page.</p>
            <Link to={myRole}> Go To My Role.</Link>
            <button onClick={logout}>Sign Out</button>
        </div>
       );
    } 
  return (
    children
  )
}

export default ProtectedRoute
