import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Edge TTS constants
const TRUSTED_CLIENT_TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
const WSS_URL = `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}&ConnectionId=`;
const VOICE_ZH = "zh-CN-XiaoxiaoNeural";
const VOICE_EN = "en-US-JennyNeural";
const OUTPUT_FORMAT = "audio-24khz-48kbitrate-mono-mp3";

function generateConnId(): string {
  return crypto.randomUUID().replace(/-/g, "");
}

function dateToString(): string {
  return new Date().toUTCString();
}

function buildSSML(text: string, voice: string): string {
  return `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>
  <voice name='${voice}'>
    <prosody pitch='+0Hz' rate='+0%' volume='+0%'>
      ${escapeXml(text)}
    </prosody>
  </voice>
</speak>`;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function detectLang(text: string): string {
  // Simple heuristic: if >30% CJK chars, use Chinese voice
  const cjk = text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g);
  const ratio = (cjk?.length || 0) / text.length;
  return ratio > 0.15 ? VOICE_ZH : VOICE_EN;
}

async function synthesize(text: string, voice: string): Promise<Uint8Array> {
  const connId = generateConnId();
  const url = WSS_URL + connId;

  const ws = new WebSocket(url, {
    // @ts-ignore — Deno supports headers in WebSocket constructor
  });

  return new Promise<Uint8Array>((resolve, reject) => {
    const audioChunks: Uint8Array[] = [];
    let resolved = false;
    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        try { ws.close(); } catch {}
        reject(new Error("TTS timeout"));
      }
    }, 30000);

    ws.onopen = () => {
      // Send config message
      const configMsg = `Content-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n{
        "context": {
          "synthesis": {
            "audio": {
              "metadataoptions": { "sentenceBoundaryEnabled": "false", "wordBoundaryEnabled": "false" },
              "outputFormat": "${OUTPUT_FORMAT}"
            }
          }
        }
      }`;
      ws.send(configMsg);

      // Send SSML
      const requestId = generateConnId();
      const ssml = buildSSML(text, voice);
      const ssmlMsg = `X-RequestId:${requestId}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${dateToString()}\r\nPath:ssml\r\n\r\n${ssml}`;
      ws.send(ssmlMsg);
    };

    ws.onmessage = (event: MessageEvent) => {
      if (typeof event.data === "string") {
        if (event.data.includes("Path:turn.end")) {
          resolved = true;
          clearTimeout(timeout);
          ws.close();
          // Concatenate audio chunks
          const totalLen = audioChunks.reduce((s, c) => s + c.length, 0);
          const result = new Uint8Array(totalLen);
          let offset = 0;
          for (const chunk of audioChunks) {
            result.set(chunk, offset);
            offset += chunk.length;
          }
          resolve(result);
        }
      } else if (event.data instanceof ArrayBuffer) {
        // Binary message: audio data with header
        const view = new DataView(event.data);
        // First 2 bytes = header length
        const headerLen = view.getUint16(0);
        const audioData = new Uint8Array(event.data, 2 + headerLen);
        audioChunks.push(audioData);
      } else if (event.data instanceof Blob) {
        // Handle Blob type
        event.data.arrayBuffer().then((ab: ArrayBuffer) => {
          const view = new DataView(ab);
          const headerLen = view.getUint16(0);
          const audioData = new Uint8Array(ab, 2 + headerLen);
          audioChunks.push(audioData);
        });
      }
    };

    ws.onerror = (e: Event) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);
        reject(new Error("WebSocket error"));
      }
    };

    ws.onclose = () => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);
        // Might have collected some audio
        const totalLen = audioChunks.reduce((s, c) => s + c.length, 0);
        if (totalLen > 0) {
          const result = new Uint8Array(totalLen);
          let offset = 0;
          for (const chunk of audioChunks) {
            result.set(chunk, offset);
            offset += chunk.length;
          }
          resolve(result);
        } else {
          reject(new Error("No audio data received"));
        }
      }
    };
  });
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

    // Strip markdown formatting for cleaner TTS
    const cleanText = text
      .replace(/#{1,6}\s/g, "")
      .replace(/\*{1,3}(.*?)\*{1,3}/g, "$1")
      .replace(/`{1,3}[^`]*`{1,3}/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[-*+]\s/g, "")
      .replace(/\n{2,}/g, ". ")
      .replace(/\n/g, " ")
      .trim();

    const voice = requestedVoice || detectLang(cleanText);
    const audioData = await synthesize(cleanText, voice);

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
