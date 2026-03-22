import { useState, useRef, useCallback, useEffect } from "react";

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
    recog.lang = "en-US";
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

// TTS via Web Speech API with smart voice selection
// Picks the best available neural/natural voice
function pickBestVoice(lang: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  // Prefer neural/natural/premium voices
  const preferredKeywords = ["neural", "natural", "premium", "enhanced"];
  const langVoices = voices.filter((v) => v.lang.startsWith(lang.split("-")[0]));

  // Try to find a neural/natural voice
  for (const kw of preferredKeywords) {
    const match = langVoices.find((v) => v.name.toLowerCase().includes(kw));
    if (match) return match;
  }

  // Prefer specific high-quality voices by name
  const preferredNames = [
    // English
    "Microsoft Emma", "Microsoft Aria", "Microsoft Jenny", "Google US English",
    "Samantha", "Karen", "Daniel",
    // Chinese
    "Microsoft Xiaoxiao", "Microsoft Yunxi", "Google 普通话",
  ];
  for (const name of preferredNames) {
    const match = langVoices.find((v) => v.name.includes(name));
    if (match) return match;
  }

  // Fall back to any voice for the language
  return langVoices[0] || voices[0] || null;
}

export function useSpeechSynthesis() {
  const [speaking, setSpeaking] = useState(false);
  const [voicesLoaded, setVoicesLoaded] = useState(false);

  // Pre-load voices (they load async in some browsers)
  useEffect(() => {
    if (!window.speechSynthesis) return;

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) setVoicesLoaded(true);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const speak = useCallback((text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();

    // Clean markdown for better speech
    const cleanText = text
      .replace(/#{1,6}\s/g, "")
      .replace(/\*{1,3}(.*?)\*{1,3}/g, "$1")
      .replace(/`{1,3}[^`]*`{1,3}/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[-*+]\s/g, "")
      .replace(/\n{2,}/g, ". ")
      .replace(/\n/g, " ")
      .trim();

    // Detect language
    const cjk = cleanText.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g);
    const lang = ((cjk?.length || 0) / cleanText.length) > 0.15 ? "zh-CN" : "en-US";

    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = lang;
    utter.rate = 1.0;
    utter.pitch = 1.0;

    const bestVoice = pickBestVoice(lang);
    if (bestVoice) {
      utter.voice = bestVoice;
      console.log("TTS using voice:", bestVoice.name);
    }

    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);

    window.speechSynthesis.speak(utter);
  }, [voicesLoaded]);

  const stop = useCallback(() => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  return { speaking, speak, stop };
}
