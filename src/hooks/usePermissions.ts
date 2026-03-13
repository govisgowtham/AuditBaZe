import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

export interface ModulePermission {
  module: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_share: boolean;
}

export function usePermissions() {
  const { user, profile } = useAuth();
  const [permissions, setPermissions] = useState<ModulePermission[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPermissions = useCallback(async () => {
    if (!user) { setPermissions([]); setLoading(false); return; }
    
    // Admins have all permissions
    if (profile?.role === "admin") {
      setPermissions([]);
      setLoading(false);
      return;
    }

    try {
      const { data } = await (supabase as any)
        .from("user_module_permissions")
        .select("module, can_view, can_create, can_edit, can_delete, can_share")
        .eq("user_id", user.id);
      
      setPermissions(data || []);
    } catch {
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  }, [user, profile?.role]);

  useEffect(() => { fetchPermissions(); }, [fetchPermissions]);

  const isAdmin = profile?.role === "admin";

  const canView = (module: string): boolean => {
    if (isAdmin) return true;
    const perm = permissions.find(p => p.module.toLowerCase() === module.toLowerCase());
    return perm?.can_view ?? false;
  };

  const canCreate = (module: string): boolean => {
    if (isAdmin) return true;
    const perm = permissions.find(p => p.module.toLowerCase() === module.toLowerCase());
    return perm?.can_create ?? false;
  };

  const canEdit = (module: string): boolean => {
    if (isAdmin) return true;
    const perm = permissions.find(p => p.module.toLowerCase() === module.toLowerCase());
    return perm?.can_edit ?? false;
  };

  const canDelete = (module: string): boolean => {
    if (isAdmin) return true;
    const perm = permissions.find(p => p.module.toLowerCase() === module.toLowerCase());
    return perm?.can_delete ?? false;
  };

  const canShare = (module: string): boolean => {
    if (isAdmin) return true;
    const perm = permissions.find(p => p.module.toLowerCase() === module.toLowerCase());
    return perm?.can_share ?? false;
  };

  const hasAnyPermission = (module: string): boolean => {
    if (isAdmin) return true;
    const perm = permissions.find(p => p.module.toLowerCase() === module.toLowerCase());
    if (!perm) return false;
    return perm.can_view || perm.can_create || perm.can_edit || perm.can_delete || perm.can_share;
  };

  return { permissions, loading, canView, canCreate, canEdit, canDelete, canShare, hasAnyPermission, isAdmin };
}
