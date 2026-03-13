import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    // GET: Validate token & return file info or download URL
    if (req.method === "GET") {
      const url = new URL(req.url);
      const token = url.searchParams.get("token");
      const download = url.searchParams.get("download") === "true";

      if (!token) {
        return new Response(JSON.stringify({ error: "Token required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Fetch share link
      const { data: link, error: linkErr } = await supabase
        .from("document_share_links")
        .select("*")
        .eq("token", token)
        .maybeSingle();

      if (linkErr || !link) {
        return new Response(JSON.stringify({ error: "Invalid or expired link" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Check expiry
      if (new Date(link.expires_at) < new Date()) {
        return new Response(JSON.stringify({ error: "This link has expired" }), {
          status: 410,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Update accessed_at
      await supabase
        .from("document_share_links")
        .update({ accessed_at: new Date().toISOString() })
        .eq("id", link.id);

      // Fetch file info
      const { data: file } = await supabase
        .from("document_files")
        .select("*, document_subfolders!inner(subfolder_name, document_folders!inner(folder_name, business_id, businesses!inner(business_name, clients!inner(client_name))))")
        .eq("id", link.file_id)
        .maybeSingle();

      if (!file) {
        return new Response(JSON.stringify({ error: "File not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (download && link.permission === "download") {
        // Generate signed URL (1 hour)
        const { data: signedUrl, error: signErr } = await supabase.storage
          .from("documents")
          .createSignedUrl(file.file_path, 3600);

        if (signErr) {
          return new Response(JSON.stringify({ error: "Download failed" }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        return new Response(JSON.stringify({ download_url: signedUrl.signedUrl }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Generate preview URL (for viewing)
      const { data: previewUrl } = await supabase.storage
        .from("documents")
        .createSignedUrl(file.file_path, 3600);

      const subfolder = file.document_subfolders as any;
      const folder = subfolder?.document_folders;
      const business = folder?.businesses;

      return new Response(JSON.stringify({
        file: {
          id: file.id,
          file_name: file.file_name,
          mime_type: file.mime_type,
          file_size: file.file_size,
          uploaded_at: file.uploaded_at,
          category: subfolder?.subfolder_name || "Document",
          business_name: business?.business_name || "Unknown",
          client_name: business?.clients?.client_name || "Unknown",
        },
        permission: link.permission,
        preview_url: previewUrl?.signedUrl || null,
        expires_at: link.expires_at,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // POST: Create share link (requires auth)
    if (req.method === "POST") {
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
      const { data: { user } } = await callerClient.auth.getUser();
      if (!user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Check admin or employee role
      const { data: role } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .in("role", ["admin", "employee"])
        .maybeSingle();

      if (!role) {
        return new Response(JSON.stringify({ error: "Insufficient permissions" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const body = await req.json();
      const { file_id, permission = "view", expires_hours = 24 } = body;

      if (!file_id) {
        return new Response(JSON.stringify({ error: "file_id required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const expires_at = new Date(Date.now() + expires_hours * 60 * 60 * 1000).toISOString();

      const { data: link, error: insertErr } = await supabase
        .from("document_share_links")
        .insert({
          file_id,
          created_by: user.id,
          permission,
          expires_at,
        })
        .select()
        .single();

      if (insertErr) {
        return new Response(JSON.stringify({ error: insertErr.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ link }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
