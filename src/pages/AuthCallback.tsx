import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

const AuthCallback = () => {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.substring(1));

        const errorDesc = searchParams.get("error_description") || hashParams.get("error_description");
        if (errorDesc) {
          setError(errorDesc.includes("expired")
            ? "Login link expired. Please request a new magic link."
            : errorDesc);
          setTimeout(() => navigate("/login", { replace: true }), 2500);
          return;
        }

        const code = searchParams.get("code");
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            setError("Authentication failed. Please request a new magic link.");
            setTimeout(() => navigate("/login", { replace: true }), 2500);
            return;
          }
        }

        let session = (await supabase.auth.getSession()).data.session;

        if (!session) {
          await new Promise((resolve) => setTimeout(resolve, 250));
          session = (await supabase.auth.getSession()).data.session;
        }

        if (!session) {
          setError("Authentication session not found. Please login again.");
          setTimeout(() => navigate("/login", { replace: true }), 2500);
          return;
        }

        const [{ data: roleData }, { data: profileData }] = await Promise.all([
          (supabase as any)
            .from("user_roles")
            .select("role")
            .eq("user_id", session.user.id)
            .limit(1)
            .maybeSingle(),
          supabase
            .from("profiles")
            .select("role")
            .eq("user_id", session.user.id)
            .maybeSingle(),
        ]);

        const role = roleData?.role || profileData?.role || "admin";
        const dashboardMap: Record<string, string> = {
          admin: "/admin",
          employee: "/employee",
          client: "/client",
        };

        navigate(dashboardMap[role] || "/admin", { replace: true });
      } catch {
        setError("Something went wrong. Redirecting to login...");
        setTimeout(() => navigate("/login", { replace: true }), 2500);
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4">
        {error ? (
          <>
            <p className="text-destructive font-medium">{error}</p>
            <p className="text-sm text-muted-foreground">Redirecting to login...</p>
          </>
        ) : (
          <>
            <Loader2 className="w-8 h-8 animate-spin text-accent mx-auto" />
            <p className="text-sm text-muted-foreground">Verifying authentication...</p>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthCallback;
