import { Navigate } from "react-router-dom";
import { getSessionUser, hasModule, isAuthenticated } from "../utils/session";

// Sends anonymous users to the login page, users that must change the password to /trocar-senha,
// and users without the module to the home page.
export default function ProtectedRoute({ module, children }) {
    if (!isAuthenticated()) {
        return <Navigate to="/" replace />;
    }

    if (getSessionUser()?.mustChangePassword) {
        return <Navigate to="/trocar-senha" replace />;
    }

    if (module && !hasModule(module)) {
        return <Navigate to="/inicio" replace />;
    }

    return children;
}
