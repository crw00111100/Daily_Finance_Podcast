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
        const { email } = await req.json();
        if (!email) {
            return new Response(
                JSON.stringify({ error: "Email is required" }),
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

        const siteUrl = Deno.env.get("SITE_URL") || "https://daily-finance-podcast.lovable.app";
        const unsubscribeUrl = `${siteUrl}/unsubscribe?email=${encodeURIComponent(email)}`;

        const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; background: #f9fafb; }
    .container { max-width: 560px; margin: 40px auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 36px 32px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .header p { margin: 8px 0 0; opacity: 0.9; font-size: 14px; }
    .body { padding: 32px; }
    .check { font-size: 48px; text-align: center; margin-bottom: 16px; }
    h2 { text-align: center; color: #1a1a2e; }
    p { color: #555; }
    .highlight-box { background: #f0f4ff; border-radius: 8px; padding: 16px 20px; margin: 20px 0; font-size: 14px; color: #3a3a6e; }
    .cta-button { display: block; width: fit-content; margin: 24px auto; background: #667eea; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; text-align: center; }
    .footer { text-align: center; padding: 20px 32px; border-top: 1px solid #eee; font-size: 12px; color: #999; }
    .footer a { color: #999; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎙️ Daily Finance Podcast</h1>
      <p>Your daily market intelligence, simplified</p>
    </div>
    <div class="body">
      <div class="check">✅</div>
      <h2>You're subscribed!</h2>
      <p>Welcome aboard! You'll now receive a <strong>daily financial news digest</strong> every morning, covering the most market-moving stories of the day — explained in plain English.</p>
      <div class="highlight-box">
        📧 <strong>Subscribed email:</strong> ${email}<br><br>
        📅 <strong>What to expect:</strong> A concise email each morning with top news stories, market impact analysis, and a link to the full podcast episode.
      </div>
      <a href="${siteUrl}" class="cta-button">🎧 Listen to Today's Podcast</a>
    </div>
    <div class="footer">
      <p>© 2025 Daily Finance Podcast. Making financial news accessible to everyone.</p>
      <p>Don't want these emails? <a href="${unsubscribeUrl}">Unsubscribe</a></p>
    </div>
  </div>
</body>
</html>`;

        const resendRes = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${resendApiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                from: "Daily Finance Podcast <onboarding@resend.dev>",
                to: [email],
                subject: "✅ You're subscribed to Daily Finance Podcast!",
                html,
            }),
        });

        if (!resendRes.ok) {
            const err = await resendRes.text();
            console.error("Resend error:", err);
            return new Response(
                JSON.stringify({ error: "Failed to send confirmation email" }),
                { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        return new Response(
            JSON.stringify({ success: true }),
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
