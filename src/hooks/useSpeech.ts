import { useState, useRef, useCallback } from "react";


type SpeechRecognitionType = typeof window extends { SpeechRecognition: infer T } ? T : any;

// STT via Web Speech API
export function useSpeechRecognition(onResult: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const recogRef = useRef<any>(null);

  const startListening = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert("Your browser does not support speech recognition.");
      return;
    }

    const recog = new SR();
    recog.lang = "zh-CN"; // default Chinese, will also pick up English
    recog.interimResults = false;
    recog.maxAlternatives = 1;

    recog.onresult = (e: SpeechRecognitionEvent) => {
      const text = e.results[0]?.[0]?.transcript;
      if (text) onResult(text);
    };
    recog.onend = () => setListening(false);
    recog.onerror = () => setListening(false);

    recogRef.current = recog;
    recog.start();
    setListening(true);
  }, [onResult]);

  const stopListening = useCallback(() => {
    recogRef.current?.stop();
    setListening(false);
  }, []);

  return { listening, startListening, stopListening };
}

// TTS via Edge-TTS (Microsoft Neural Voices)
const TTS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/tts`;

export function useSpeechSynthesis() {
  const [speaking, setSpeaking] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const speak = useCallback(async (text: string) => {
    // Stop any current playback
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    abortRef.current?.abort();

    if (!text.trim()) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setSpeaking(true);

    try {
      const resp = await fetch(TTS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      });

      if (!resp.ok) {
        console.error("TTS error:", resp.status);
        setSpeaking(false);
        return;
      }

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onended = () => {
        setSpeaking(false);
        URL.revokeObjectURL(url);
        audioRef.current = null;
      };
      audio.onerror = () => {
        setSpeaking(false);
        URL.revokeObjectURL(url);
        audioRef.current = null;
      };

      await audio.play();
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        console.error("TTS playback error:", e);
      }
      setSpeaking(false);
    }
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setSpeaking(false);
  }, []);

  return { speaking, speak, stop };
}
