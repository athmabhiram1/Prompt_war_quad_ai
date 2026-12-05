import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: Event) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  const ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
  return (ctor ?? null) as (new () => SpeechRecognitionLike) | null;
}

export function recognitionAvailable(): boolean {
  return getRecognitionCtor() !== null;
}

/**
 * Web Speech fallback (Chrome) when Sarvam STT is unreachable.
 * en-IN, single utterance.
 */
export function useSpeechRecognition() {
  const [listening, setListening] = useState(false);
  const [supported] = useState(() => recognitionAvailable());
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const stop = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      /* already stopped */
    }
    setListening(false);
  }, []);

  useEffect(() => stop, [stop]);

  const listenOnce = useCallback(
    (timeoutMs = 15000): Promise<string | null> =>
      new Promise((resolve) => {
        const Ctor = getRecognitionCtor();
        if (!Ctor) {
          resolve(null);
          return;
        }
        const rec = new Ctor();
        recRef.current = rec;
        rec.lang = "en-IN";
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        let done = false;
        const finish = (value: string | null) => {
          if (done) return;
          done = true;
          window.clearTimeout(timer);
          setListening(false);
          resolve(value);
        };
        const timer = window.setTimeout(() => {
          try {
            rec.abort();
          } catch {
            /* noop */
          }
          finish(null);
        }, timeoutMs);
        rec.onresult = (event: Event) => {
          const e = event as unknown as {
            results?: ArrayLike<ArrayLike<{ transcript?: string }>>;
          };
          const first = e.results?.[0]?.[0]?.transcript?.trim();
          try {
            rec.stop();
          } catch {
            /* noop */
          }
          finish(first ? first : null);
        };
        rec.onerror = () => {
          finish(null);
        };
        rec.onend = () => {
          finish(null);
        };
        try {
          rec.start();
          setListening(true);
        } catch {
          finish(null);
        }
      }),
    [],
  );

  return { listenOnce, listening, supported, stop };
}
