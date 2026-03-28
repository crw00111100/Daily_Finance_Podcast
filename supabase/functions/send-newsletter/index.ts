import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { date, to } = await req.json();
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return new Response(
        JSON.stringify({ error: "Invalid date format. Use YYYY-MM-DD" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      return new Response(
        JSON.stringify({ error: "RESEND_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Query email content from database
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: newsRow } = await supabase
      .from("daily_news")
      .select("email_url")
      .eq("date", date)
      .maybeSingle();

    if (!newsRow?.email_url) {
      return new Response(
        JSON.stringify({ error: `Email content not found for date ${date}` }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const emailContentRes = await fetch(newsRow.email_url);
    if (!emailContentRes.ok) {
      return new Response(
        JSON.stringify({ error: `Failed to fetch email content from storage` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const emailData = await emailContentRes.json();

    // If `to` is provided, send only to that email; otherwise query active subscribers
    let recipientEmails: string[];

    if (to) {
      recipientEmails = [to];
    } else {
      const { data: subscribers, error: dbError } = await supabase
        .from("subscribers")
        .select("email")
        .eq("is_active", true);

      if (dbError) {
        return new Response(
          JSON.stringify({ error: "Failed to fetch subscribers" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!subscribers || subscribers.length === 0) {
        return new Response(
          JSON.stringify({ message: "No active subscribers" }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      recipientEmails = subscribers.map((s) => s.email);
    }

    // Send emails via Resend (batch, max 100 per request)
    const batchSize = 100;
    let sent = 0;
    let failed = 0;

    for (let i = 0; i < recipientEmails.length; i += batchSize) {
      const batch = recipientEmails.slice(i, i + batchSize);
      const emails = batch.map((email) => ({
        from: "Daily Finance Podcast <onboarding@resend.dev>",
        to: [email],
        subject: emailData.subject,
        html: emailData.html_content,
      }));

      const resendRes = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(emails),
      });

      if (resendRes.ok) {
        sent += batch.length;
      } else {
        failed += batch.length;
        console.error("Resend error:", await resendRes.text());
      }
    }

    return new Response(
      JSON.stringify({ sent, failed, total: recipientEmails.length }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
