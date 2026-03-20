import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Use service_role to bypass RLS for server-to-server calls
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { daily_data, podcast_mp3, email_json } = await req.json();

    if (!daily_data || !daily_data.date) {
      return new Response(
        JSON.stringify({ error: "daily_data with date is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const date = daily_data.date; // e.g. "2026-03-20"
    let podcastUrl: string | null = null;
    let emailUrl: string | null = null;

    // 1. Upload MP3 to storage
    if (podcast_mp3) {
      const mp3Bytes = Uint8Array.from(atob(podcast_mp3), (c) => c.charCodeAt(0));
      const mp3Path = `podcasts/${date}.mp3`;

      const { error: mp3Error } = await supabase.storage
        .from("assets")
        .upload(mp3Path, mp3Bytes, {
          contentType: "audio/mpeg",
          upsert: true,
        });

      if (mp3Error) {
        console.error("MP3 upload error:", mp3Error);
        return new Response(
          JSON.stringify({ error: "Failed to upload podcast MP3", details: mp3Error.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { data: mp3Public } = supabase.storage.from("assets").getPublicUrl(mp3Path);
      podcastUrl = mp3Public.publicUrl;
    }

    // 2. Upload email JSON to storage
    if (email_json) {
      const emailBytes = new TextEncoder().encode(
        typeof email_json === "string" ? email_json : JSON.stringify(email_json)
      );
      const emailPath = `emails/email_${date}.json`;

      const { error: emailError } = await supabase.storage
        .from("assets")
        .upload(emailPath, emailBytes, {
          contentType: "application/json",
          upsert: true,
        });

      if (emailError) {
        console.error("Email JSON upload error:", emailError);
        return new Response(
          JSON.stringify({ error: "Failed to upload email JSON", details: emailError.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { data: emailPublic } = supabase.storage.from("assets").getPublicUrl(emailPath);
      emailUrl = emailPublic.publicUrl;
    }

    // 3. Upsert into daily_news table
    const row = {
      date,
      stories: daily_data.stories || [],
      total_stories: daily_data.stories?.length || 0,
      podcast_url: podcastUrl,
      email_url: emailUrl,
    };

    const { data: upsertData, error: upsertError } = await supabase
      .from("daily_news")
      .upsert(row, { onConflict: "date" })
      .select()
      .single();

    if (upsertError) {
      console.error("Upsert error:", upsertError);
      return new Response(
        JSON.stringify({ error: "Failed to upsert daily_news", details: upsertError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        podcast_url: podcastUrl,
        email_url: emailUrl,
        record: upsertData,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("sync-daily-data error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
