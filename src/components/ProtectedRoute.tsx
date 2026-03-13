import { Navigate } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Profile still loading (race condition) - wait instead of redirecting
  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
      </div>
    );
  }

  // If allowedRoles specified, check role
  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    const dashboardMap: Record<string, string> = {
      admin: "/admin",
      employee: "/employee",
      client: "/client",
    };
    return <Navigate to={dashboardMap[profile.role] || "/login"} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
