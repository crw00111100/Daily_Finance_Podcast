import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { EdgeTTS } from "npm:edge-tts-universal@^1.4.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const VOICE_ZH = "zh-CN-XiaoxiaoNeural";
const VOICE_EN = "en-US-EmmaMultilingualNeural";

function detectLang(text: string): string {
  const cjk = text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g);
  const ratio = (cjk?.length || 0) / text.length;
  return ratio > 0.15 ? VOICE_ZH : VOICE_EN;
}

function cleanMarkdown(text: string): string {
  return text
    .replace(/#{1,6}\s/g, "")
    .replace(/\*{1,3}(.*?)\*{1,3}/g, "$1")
    .replace(/`{1,3}[^`]*`{1,3}/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[-*+]\s/g, "")
    .replace(/\n{2,}/g, ". ")
    .replace(/\n/g, " ")
    .trim();
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { text, voice: requestedVoice } = await req.json();

    if (!text || typeof text !== "string" || text.length > 5000) {
      return new Response(
        JSON.stringify({ error: "Text is required and must be under 5000 chars" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const cleanText = cleanMarkdown(text);
    const voice = requestedVoice || detectLang(cleanText);

    // Use EdgeTTS simple API
    const tts = new EdgeTTS(cleanText, voice);
    const result = await tts.synthesize();
    
    // Get audio as ArrayBuffer
    const audioArrayBuffer = await result.audio.arrayBuffer();
    const audioData = new Uint8Array(audioArrayBuffer);

    return new Response(audioData, {
      headers: {
        ...corsHeaders,
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (e) {
    console.error("TTS error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "TTS failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
