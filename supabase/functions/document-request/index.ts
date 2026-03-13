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

    const { client_id, business_id, subfolder_id, document_name, requested_by, notes, send_email, send_whatsapp, email, document_type, message } = await req.json();

    if (!client_id || !document_name || !requested_by) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create document request record
    const { data: request, error: insertErr } = await supabase
      .from("document_requests")
      .insert({
        client_id,
        business_id: business_id || null,
        subfolder_id: subfolder_id || null,
        document_name,
        requested_by,
        notes: notes || null,
        send_email: send_email !== false,
        send_whatsapp: send_whatsapp || false,
        message: message || null,
        document_type: document_type || null,
      })
      .select()
      .single();

    if (insertErr) throw insertErr;

    // Get client info for email
    const { data: client } = await supabase
      .from("clients")
      .select("client_name, email")
      .eq("id", client_id)
      .single();

    // Get business info
    let businessName = "";
    if (business_id) {
      const { data: biz } = await supabase
        .from("businesses")
        .select("business_name")
        .eq("id", business_id)
        .single();
      businessName = biz?.business_name || "";
    }

    // Get requester info
    const { data: requester } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("user_id", requested_by)
      .single();

    // Log activity
    await supabase.from("activity_logs").insert({
      action: "Document Requested",
      detail: `${document_name} requested from ${client?.client_name || "Unknown"}${businessName ? ` (${businessName})` : ""}`,
      entity_type: "document_request",
      entity_id: request.id,
    });

    // Create notification for the client user
    const { data: clientProfile } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("client_id", client_id)
      .limit(1)
      .maybeSingle();

    if (clientProfile) {
      await supabase.from("notifications").insert({
        user_id: clientProfile.user_id,
        title: "Document Request",
        message: `Please upload: ${document_name}${businessName ? ` for ${businessName}` : ""}`,
        type: "request",
        link: "/client",
      });
    }

    console.log(`[DOC REQUEST] ${document_name} requested from ${client?.client_name} by ${requester?.full_name}`);

    return new Response(JSON.stringify({ 
      success: true, 
      request,
      client_name: client?.client_name,
      client_email: client?.email,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Document request error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
