import { useState, useRef, useEffect, useCallback } from "react";

import { MessageCircle, X, Send, Loader2, LogIn, Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSpeechRecognition, useSpeechSynthesis } from "@/hooks/useSpeech";
type Msg = { role: "user" | "assistant"; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
const DAILY_LIMIT = 3;

async function streamChat({
  messages,
  date,
  token,
  onDelta,
  onDone,
  onError,
  onRemaining,
}: {
  messages: Msg[];
  date: string;
  token: string;
  onDelta: (text: string) => void;
  onDone: () => void;
  onError: (msg: string, isLimit?: boolean) => void;
  onRemaining: (n: number) => void;
}) {
  const resp = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ messages, date }),
  });

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: "Request failed" }));
    if (resp.status === 429 && err.remaining === 0) {
      onError("You've reached today's chat limit. Come back tomorrow!", true);
    } else {
      onError(err.error || "Request failed");
    }
    return;
  }

  const remaining = resp.headers.get("X-Remaining");
  if (remaining !== null) onRemaining(parseInt(remaining, 10));

  if (!resp.body) {
    onError("No response stream");
    return;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let idx: number;
    while ((idx = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (!line.startsWith("data: ")) continue;
      const json = line.slice(6).trim();
      if (json === "[DONE]") {
        onDone();
        return;
      }
      try {
        const parsed = JSON.parse(json);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) onDelta(content);
      } catch {
        buffer = line + "\n" + buffer;
        break;
      }
    }
  }
  onDone();
}

const Chatbot = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { user, session } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const onSpeechResult = useCallback((text: string) => {
    setInput((prev) => (prev ? prev + " " + text : text));
  }, []);
  const { listening, startListening, stopListening } = useSpeechRecognition(onSpeechResult);
  const { speaking, speak, stop: stopSpeaking } = useSpeechSynthesis();

  const date = searchParams.get("date") || (() => {
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
  })();

  // Fetch remaining count on open
  useEffect(() => {
    if (!open || !user) return;
    const today = new Date().toISOString().slice(0, 10);
    supabase
      .from("chat_usage")
      .select("message_count")
      .eq("user_id", user.id)
      .eq("date", today)
      .maybeSingle()
      .then(({ data }) => {
        setRemaining(DAILY_LIMIT - (data?.message_count ?? 0));
      });
  }, [open, user]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    if (remaining !== null && remaining <= 0) {
      toast.error("You've reached today's chat limit. Come back tomorrow!");
      return;
    }

    const userMsg: Msg = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    let assistantSoFar = "";
    const upsert = (chunk: string) => {
      assistantSoFar += chunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };

    try {
      await streamChat({
        messages: [...messages, userMsg],
        date,
        token: session?.access_token || "",
        onDelta: upsert,
        onDone: () => setLoading(false),
        onError: (msg, isLimit) => {
          if (isLimit) setRemaining(0);
          toast.error(msg);
          setLoading(false);
        },
        onRemaining: (n) => setRemaining(n),
      });
    } catch {
      toast.error("Failed to connect to AI");
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full text-white shadow-glow hover:scale-110 transition-transform flex items-center justify-center"
        style={{ background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" }}
        aria-label="Open chat"
      >
        <MessageCircle className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-[380px] h-[520px] glass-strong rounded-3xl shadow-elevation-lg flex flex-col overflow-hidden border border-border/30 animate-fade-in">
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-4 text-white"
        style={{ background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" }}
      >
        <div className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5" />
          <span className="font-semibold text-sm">AI Financial Assistant</span>
        </div>
        <div className="flex items-center gap-3">
          {remaining !== null && (
            <span className="text-xs opacity-80">{remaining}/{DAILY_LIMIT}</span>
          )}
          <button onClick={() => setOpen(false)} className="hover:opacity-70 transition-opacity">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Not logged in */}
      {!user ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, hsl(235 60% 70% / 0.15), hsl(245 55% 75% / 0.15))" }}
          >
            <LogIn className="w-7 h-7 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-card-foreground mb-1">Sign in required</p>
            <p className="text-sm text-muted-foreground">
              Create an account or sign in to chat with our AI financial assistant.
            </p>
          </div>
          <button
            onClick={() => { setOpen(false); navigate("/auth"); }}
            className="px-6 py-2.5 rounded-full text-white text-sm font-medium hover:scale-105 transition-transform"
            style={{ background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" }}
          >
            Sign In / Sign Up
          </button>
        </div>
      ) : (
        <>
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 && (
              <div className="text-center text-muted-foreground text-sm py-8">
                <p className="mb-2">👋 Hi! Ask me anything about today's financial news.</p>
                <p className="text-xs mb-2">💡 Tip: Switch dates on the main page to ask about past news too!</p>
                <p className="text-xs mb-3">e.g. "What's the biggest story today?" or "Explain the impact on tech stocks"</p>
                <p className="text-xs opacity-60">⚡ Free users: {DAILY_LIMIT} messages per day</p>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] ${msg.role === "assistant" ? "group" : ""}`}>
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "text-white whitespace-pre-wrap"
                        : "glass text-card-foreground"
                    }`}
                    style={msg.role === "user" ? { background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" } : {}}
                  >
                    {msg.role === "user" ? (
                      msg.content
                    ) : (
                      <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:my-1 [&>ul]:my-1 [&>ol]:my-1 [&>h1]:text-base [&>h2]:text-sm [&>h3]:text-sm">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                  {msg.role === "assistant" && msg.content && (
                    <button
                      onClick={() => speaking ? stopSpeaking() : speak(msg.content)}
                      className="mt-1 ml-1 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
                      aria-label={speaking ? "Stop speaking" : "Read aloud"}
                    >
                      {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {loading && messages[messages.length - 1]?.role !== "assistant" && (
              <div className="flex justify-start">
                <div className="glass rounded-2xl px-4 py-2.5">
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-border/30">
            {remaining !== null && remaining <= 0 ? (
              <p className="text-center text-xs text-muted-foreground py-2">
                You've reached today's chat limit. Come back tomorrow!
              </p>
            ) : (
              <form
                onSubmit={(e) => { e.preventDefault(); send(); }}
                className="flex items-center gap-1.5"
              >
                <button
                  type="button"
                  onClick={listening ? stopListening : startListening}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                    listening
                      ? "text-white animate-pulse"
                      : "text-muted-foreground hover:text-foreground hover:scale-105"
                  }`}
                  style={listening ? { background: "linear-gradient(135deg, hsl(0 70% 55%), hsl(10 70% 60%))" } : {}}
                  aria-label={listening ? "Stop recording" : "Voice input"}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={listening ? "Listening..." : "Ask about today's news..."}
                  className="flex-1 bg-transparent text-sm text-card-foreground placeholder:text-muted-foreground outline-none px-2 py-2"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white disabled:opacity-40 hover:scale-105 transition-transform"
                  style={{ background: "linear-gradient(135deg, hsl(235 60% 70%), hsl(245 55% 75%))" }}
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Chatbot;
