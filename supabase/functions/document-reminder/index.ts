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

    // Find pending document requests that need reminders
    const now = new Date();
    const { data: pendingRequests, error } = await supabase
      .from("document_requests")
      .select("*")
      .in("status", ["Pending", "Reminder Sent"])
      .is("fulfilled_at", null);

    if (error) throw error;
    if (!pendingRequests || pendingRequests.length === 0) {
      return new Response(JSON.stringify({ message: "No pending requests" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let remindersSent = 0;

    for (const request of pendingRequests) {
      const createdAt = new Date(request.created_at);
      const hoursSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
      const lastReminder = request.last_reminder_at ? new Date(request.last_reminder_at) : null;
      const hoursSinceLastReminder = lastReminder
        ? (now.getTime() - lastReminder.getTime()) / (1000 * 60 * 60)
        : Infinity;

      // Reminder schedule: 24h, 72h (3 days), 168h (7 days) after creation
      const reminderThresholds = [24, 72, 168];
      const currentCount = request.reminder_count || 0;

      if (currentCount >= reminderThresholds.length) continue;
      
      const nextThreshold = reminderThresholds[currentCount];
      if (hoursSinceCreation < nextThreshold) continue;
      if (hoursSinceLastReminder < 20) continue; // Don't send more than once per 20h

      // Get client info
      const { data: client } = await supabase
        .from("clients")
        .select("client_name, email, phone")
        .eq("id", request.client_id)
        .single();

      // Get client's user profile for notification
      const { data: clientProfile } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("client_id", request.client_id)
        .limit(1)
        .maybeSingle();

      // Create notification
      if (clientProfile) {
        await supabase.from("notifications").insert({
          user_id: clientProfile.user_id,
          title: "Document Reminder",
          message: `Reminder: Please upload ${request.document_name}`,
          type: "request",
          link: "/client",
        });
      }

      // Update request
      await supabase
        .from("document_requests")
        .update({
          reminder_count: currentCount + 1,
          last_reminder_at: now.toISOString(),
          status: "Reminder Sent",
        })
        .eq("id", request.id);

      remindersSent++;
      console.log(`[REMINDER] Sent reminder #${currentCount + 1} for ${request.document_name} to ${client?.client_name}`);
    }

    return new Response(JSON.stringify({ success: true, reminders_sent: remindersSent }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Document reminder error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
