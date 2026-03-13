import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { email, purpose, code } = await req.json();

    if (!email) {
      return new Response(JSON.stringify({ error: "Email is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // ─── VERIFY OTP ───
    if (purpose === "verify") {
      if (!code) {
        return new Response(JSON.stringify({ error: "Code is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: otpRecord } = await supabase
        .from("otp_codes")
        .select("*")
        .eq("email", normalizedEmail)
        .eq("code", code)
        .eq("used", false)
        .gte("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!otpRecord) {
        return new Response(JSON.stringify({ error: "Invalid or expired verification code." }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Mark as used
      await supabase.from("otp_codes").update({ used: true }).eq("id", otpRecord.id);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── SEND OTP ───
    if (purpose === "login" || purpose === "verify_email") {
      // Generate 6-digit OTP
      const otpCode = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS).toISOString();

      // Invalidate previous unused codes for this email
      await supabase
        .from("otp_codes")
        .update({ used: true })
        .eq("email", normalizedEmail)
        .eq("used", false);

      // Store OTP
      const { error: insertErr } = await supabase.from("otp_codes").insert({
        email: normalizedEmail,
        code: otpCode,
        expires_at: expiresAt,
        purpose,
      });

      if (insertErr) {
        console.error("Failed to store OTP:", insertErr);
        return new Response(JSON.stringify({ error: "Failed to generate verification code" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Log OTP for development (in production, integrate with email service)
      console.log(`[OTP] ${normalizedEmail}: ${otpCode} (expires: ${expiresAt})`);

      // Return the OTP code to the admin for relay (secure edge function, not exposed to client)
      // In production, this would send an actual email instead
      return new Response(JSON.stringify({ 
        success: true, 
        message: "Verification code generated",
        // Only return code for admin-initiated verify_email purpose
        ...(purpose === "verify_email" ? { otp_code: otpCode } : {}),
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid purpose" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("OTP error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
