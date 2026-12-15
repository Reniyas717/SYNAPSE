import { useEffect, useRef, useState } from "react";

interface Recognizer {
  lang: string;
  start(): void;
  abort(): void;
  onresult: (event: { results: { transcript: string }[][] }) => void;
  onend: () => void;
  onerror: () => void;
}
type Engine = new () => Recognizer;

function engine() {
  const host = window as Window & {
    SpeechRecognition?: Engine;
    webkitSpeechRecognition?: Engine;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition;
}

export function useSpeech(append: (text: string) => void) {
  const ref = useRef<Recognizer | null>(null);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState("");

  function stop() {
    const current = ref.current;
    ref.current = null;
    current?.abort();
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    setListening(false);
    setNotice("");
  }

  useEffect(
    () => () => {
      const current = ref.current;
      ref.current = null;
      current?.abort();
      window.speechSynthesis?.cancel();
    },
    [],
  );

  function dictate() {
    stop();
    if (listening) return;
    const Speech = engine();
    if (!Speech)
      return setNotice(
        "Dictation is unavailable here. Type your answer or use Chrome.",
      );
    try {
      const mic = new Speech();
      ref.current = mic;
      mic.lang = "en-IN";
      mic.onresult = (event) => {
        if (ref.current === mic) append(event.results[0][0].transcript);
      };
      mic.onend = () => {
        if (ref.current === mic) {
          ref.current = null;
          setListening(false);
        }
      };
      mic.onerror = () => {
        if (ref.current === mic)
          setNotice(
            "No speech captured. Check microphone access or type instead.",
          );
      };
      mic.start();
      setListening(true);
    } catch {
      stop();
      setNotice("Microphone unavailable. Type your answer instead.");
    }
  }

  function read(text: string) {
    stop();
    if (speaking) return;
    if (!window.speechSynthesis)
      return setNotice("Speech playback is unavailable in this browser.");
    const speech = new SpeechSynthesisUtterance(text.replace(/[`*#]/g, ""));
    speech.lang = "en-IN";
    speech.onend = speech.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(speech);
  }

  return { dictate, read, stop, listening, speaking, notice };
}
