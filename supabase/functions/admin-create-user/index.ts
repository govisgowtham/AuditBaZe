import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Verify the caller is an admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const callerClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user: caller } } = await callerClient.auth.getUser();
    if (!caller) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check admin role using service role client
    const { data: callerRole } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!callerRole) {
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    if (action === "create_user") {
      const { email, password, full_name, role, client_id, phone } = body;

      // Create user with service role (bypasses email confirmation)
      const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name, role, client_id: client_id || null, phone: phone || null },
      });

      if (createError) {
        return new Response(JSON.stringify({ error: createError.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Update profile with phone and account_status
      if (newUser.user) {
        await supabase
          .from("profiles")
          .update({ 
            phone: phone || null,
            account_status: "Pending Verification"
          })
          .eq("user_id", newUser.user.id);

        // If role is client and client_id is provided, auto-assign business access
        if (role === "client" && client_id) {
          const { data: clientBusinesses } = await supabase
            .from("businesses")
            .select("id")
            .eq("client_id", client_id)
            .is("deleted_at", null);

          if (clientBusinesses && clientBusinesses.length > 0) {
            const accessEntries = clientBusinesses.map((b: any) => ({
              user_id: newUser.user.id,
              business_id: b.id,
            }));
            await supabase.from("user_business_access").insert(accessEntries);
          }
        }
      }

      return new Response(JSON.stringify({ user: newUser.user }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "list_users") {
      const { data: profiles, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: roles } = await supabase.from("user_roles").select("user_id, role");
      const { data: { users: authUsers } } = await supabase.auth.admin.listUsers();

      const rolesMap: Record<string, string> = {};
      roles?.forEach((r: any) => { rolesMap[r.user_id] = r.role; });

      const enrichedProfiles = profiles?.map((p: any) => {
        const authUser = authUsers?.find((u: any) => u.id === p.user_id);
        return {
          ...p,
          email: authUser?.email || "unknown",
          auth_status: p.account_status === "Pending Verification" 
            ? "Pending Verification" 
            : authUser?.email_confirmed_at ? "Active" : "Pending",
          role: rolesMap[p.user_id] || p.role || "admin",
        };
      });

      return new Response(JSON.stringify({ users: enrichedProfiles }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "activate_user") {
      const { user_id } = body;
      const { error } = await supabase
        .from("profiles")
        .update({ account_status: "Active" })
        .eq("user_id", user_id);

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "assign_employee_client") {
      const { employee_user_id, client_id } = body;
      const { error } = await supabase
        .from("employee_client_assignments")
        .upsert({ employee_user_id, client_id }, { onConflict: "employee_user_id,client_id" });

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "unassign_employee_client") {
      const { employee_user_id, client_id } = body;
      const { error } = await supabase
        .from("employee_client_assignments")
        .delete()
        .eq("employee_user_id", employee_user_id)
        .eq("client_id", client_id);

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "assign_business_access") {
      const { user_id, business_id } = body;
      const { error } = await supabase
        .from("user_business_access")
        .upsert({ user_id, business_id }, { onConflict: "user_id,business_id" });

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "unassign_business_access") {
      const { user_id, business_id } = body;
      const { error } = await supabase
        .from("user_business_access")
        .delete()
        .eq("user_id", user_id)
        .eq("business_id", business_id);

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "get_assignments") {
      const { data: employeeAssignments } = await supabase
        .from("employee_client_assignments")
        .select("*");

      const { data: businessAccess } = await supabase
        .from("user_business_access")
        .select("*");

      return new Response(JSON.stringify({ employeeAssignments, businessAccess }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "delete_user") {
      const { user_id } = body;
      const { error } = await supabase.auth.admin.deleteUser(user_id);
      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Admin create user error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
