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

    // Fetch all active compliance items that are not completed
    const { data: items, error } = await supabase
      .from("compliance")
      .select("id, business_id, compliance_type, expiry_date, next_due_date, status, reminder_sent_days, document_name")
      .neq("status", "Completed");

    if (error) throw error;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const reminderThresholds = [60, 30, 15, 7, 6, 5, 4, 3, 2, 1, 0];

    let remindersQueued = 0;

    for (const item of (items || [])) {
      const dateField = item.expiry_date || item.next_due_date;
      if (!dateField) continue;

      const expiryDate = new Date(dateField);
      expiryDate.setHours(0, 0, 0, 0);
      const daysRemaining = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      const alreadySent: number[] = item.reminder_sent_days || [];

      for (const threshold of reminderThresholds) {
        if (daysRemaining <= threshold && !alreadySent.includes(threshold)) {
          // Get business and client info
          const { data: biz } = await supabase
            .from("businesses")
            .select("business_name, client_id")
            .eq("id", item.business_id)
            .single();

          if (!biz) continue;

          const { data: client } = await supabase
            .from("clients")
            .select("client_name, email")
            .eq("id", biz.client_id)
            .single();

          // Log a notification for admin
          await supabase.from("activity_logs").insert({
            action: "Compliance Reminder",
            detail: `${item.compliance_type} for ${biz.business_name} (${client?.client_name || "Unknown"}) - ${daysRemaining <= 0 ? "EXPIRED" : daysRemaining + " days remaining"}`,
            entity_type: "compliance",
            entity_id: item.id,
          });

          // Update reminder_sent_days
          const updatedSent = [...alreadySent, threshold];
          await supabase
            .from("compliance")
            .update({ reminder_sent_days: updatedSent })
            .eq("id", item.id);

          remindersQueued++;
          break; // Only send one reminder per item per run
        }
      }
    }

    console.log(`Compliance reminders processed: ${remindersQueued} at ${new Date().toISOString()}`);

    return new Response(JSON.stringify({ success: true, reminders_sent: remindersQueued }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Compliance reminder error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
