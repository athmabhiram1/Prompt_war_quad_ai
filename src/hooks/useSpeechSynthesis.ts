import { useCallback, useEffect, useRef, useState } from "react";

/**
 * speechSynthesis fallback when Sarvam Bulbul TTS is unreachable.
 * Picks an en-IN voice, slow pace for Rao.
 */
export function useSpeechSynthesis() {
  const [speaking, setSpeaking] = useState(false);
  const [supported] = useState(
    () => typeof window !== "undefined" && "speechSynthesis" in window,
  );
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  const pickVoice = useCallback((): SpeechSynthesisVoice | null => {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length === 0) return null;
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith("en-in")) ??
      voices.find((v) => v.lang.toLowerCase().startsWith("en")) ??
      voices[0] ??
      null
    );
  }, []);

  useEffect(() => {
    if (!supported) return;
    window.speechSynthesis.getVoices();
    const onChange = () => window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", onChange);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", onChange);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text: string): Promise<void> =>
      new Promise((resolve) => {
        if (!supported) {
          resolve();
          return;
        }
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "en-IN";
        utter.rate = 0.9;
        utter.pitch = 0.9;
        const voice = pickVoice();
        if (voice) utter.voice = voice;
        utterRef.current = utter;
        utter.onend = () => {
          setSpeaking(false);
          resolve();
        };
        utter.onerror = () => {
          setSpeaking(false);
          resolve();
        };
        setSpeaking(true);
        window.speechSynthesis.speak(utter);
      }),
    [pickVoice, supported],
  );

  return { speak, stop, speaking, supported };
}
