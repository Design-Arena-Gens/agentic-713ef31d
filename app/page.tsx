"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import clsx from "clsx";
import { MessageBubble } from "@/components/message-bubble";
import { SuggestionChip } from "@/components/suggestion-chip";
import { StatusCard } from "@/components/status-card";
import type { ReservationContext } from "@/lib/types";

type Message = {
  role: "assistant" | "user";
  content: string;
};

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [context, setContext] = useState<ReservationContext | undefined>();
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [listening, setListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const transcriptRef = useRef("");

  const canUseVoice = useMemo(
    () =>
      typeof window !== "undefined" &&
      (Boolean((window as any).SpeechRecognition) ||
        Boolean((window as any).webkitSpeechRecognition)),
    []
  );

  const speak = useCallback((text: string) => {
    if (typeof window === "undefined") return;
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.pitch = 1;
    utterance.rate = 0.95;
    utterance.volume = 1;
    window.speechSynthesis.speak(utterance);
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;

      setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
      setDraft("");
      setIsLoading(true);

      try {
        const response = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: trimmed, context })
        });

        if (!response.ok) {
          throw new Error("Assistant request failed.");
        }

        const data = (await response.json()) as {
          reply: string;
          context: ReservationContext;
          suggestions?: string[];
        };

        setContext(data.context);
        setSuggestions(data.suggestions ?? []);
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.reply }
        ]);
        speak(data.reply);
      } catch (error) {
        console.error(error);
        const fallback =
          "Apologies, I'm having trouble connecting. Could you please try again?";
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: fallback }
        ]);
        speak(fallback);
      } finally {
        setIsLoading(false);
      }
    },
    [context, speak]
  );

  useEffect(() => {
    const intro =
      "Hello, this is Aurora, your reservations concierge at Maison Hudson in SoHo. How may I assist you this evening?";
    setMessages([{ role: "assistant", content: intro }]);
    const timer = setTimeout(() => speak(intro), 400);
    return () => clearTimeout(timer);
  }, [speak]);

  useEffect(() => {
    if (!canUseVoice) return undefined;

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return undefined;

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onstart = () => {
      transcriptRef.current = "";
      setListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          transcriptRef.current = transcript.trim();
        } else {
          interimTranscript += transcript;
        }
      }
      setDraft(
        transcriptRef.current
          ? transcriptRef.current
          : interimTranscript.trim()
      );
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      if (transcriptRef.current) {
        void sendMessage(transcriptRef.current);
      }
    };

    recognitionRef.current = recognition;
    setVoiceEnabled(true);

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [canUseVoice, sendMessage]);

  const handleSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      void sendMessage(draft);
    },
    [draft, sendMessage]
  );

  const toggleListening = useCallback(() => {
    if (!voiceEnabled || !recognitionRef.current) return;
    if (listening) {
      recognitionRef.current.stop();
      setListening(false);
    } else {
      transcriptRef.current = "";
      recognitionRef.current.start();
    }
  }, [listening, voiceEnabled]);

  const micLabel = listening ? "Listening…" : "Speak with Aurora";

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-8 px-6 pb-16 pt-12 md:flex-row">
      <section className="flex flex-1 flex-col gap-8">
        <header className="space-y-4">
          <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.4em] text-amber-300/70">
            Maison Hudson · SoHo, NYC
          </p>
          <h1 className="font-display text-4xl text-white md:text-5xl">
            Aurora, your voice-forward dining concierge.
          </h1>
          <p className="max-w-xl text-sm text-slate-300 sm:text-base">
            Secure a table, adjust plans, or learn about this evening&apos;s
            tasting menu. Speak naturally and Aurora will guide you through a
            seamless Maison Hudson reservation experience.
          </p>
        </header>

        <StatusCard context={context} />

        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 shadow-2xl backdrop-blur">
          <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-200">
                Live Conversation
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Speak or type — Aurora handles the rest.
              </p>
            </div>
            <div
              className={clsx(
                "hidden items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium md:flex",
                listening
                  ? "border-amber-400/50 bg-amber-400/10 text-amber-100"
                  : "border-slate-700 bg-slate-800/80 text-slate-400"
              )}
            >
              <span
                className={clsx(
                  "h-2 w-2 rounded-full",
                  listening ? "bg-amber-300 animate-pulse" : "bg-slate-500"
                )}
              />
              {listening ? "Listening" : "Tap to speak"}
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
            <AnimatePresence initial={false}>
              {messages.map((message, index) => (
                <motion.div
                  key={`${message.role}-${index}-${message.content.slice(0, 10)}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                >
                  <MessageBubble role={message.role}>
                    {message.content}
                  </MessageBubble>
                </motion.div>
              ))}
              {isLoading && (
                <motion.div
                  className="flex w-full justify-start"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="flex items-center gap-2 rounded-3xl bg-slate-800/60 px-4 py-3 text-xs text-slate-300">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-amber-300" />
                    Aurora is composing a response…
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t border-white/5 px-6 py-4">
              {suggestions.map((suggestion) => (
                <SuggestionChip
                  key={suggestion}
                  label={suggestion}
                  onSelect={(label) => void sendMessage(label)}
                />
              ))}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-3 border-t border-white/5 bg-slate-950/50 px-6 py-4 sm:flex-row"
          >
            <div className="flex flex-1 items-center gap-3 rounded-full border border-white/10 bg-slate-900/80 px-4 py-2">
              <input
                aria-label="Type your message"
                className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                placeholder="Ask about availability or request a reservation..."
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
              />
              {voiceEnabled && (
                <button
                  type="button"
                  onClick={toggleListening}
                  className={clsx(
                    "grid h-10 w-10 place-items-center rounded-full border transition",
                    listening
                      ? "border-amber-300 bg-amber-300/20 text-amber-100"
                      : "border-slate-700 text-slate-400 hover:border-amber-300 hover:text-amber-200"
                  )}
                >
                  <span className="sr-only">{micLabel}</span>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-5 w-5"
                  >
                    <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.93V21h2v-2.07A7 7 0 0 0 19 12h-2Z" />
                  </svg>
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={!draft.trim() || isLoading}
              className="inline-flex items-center justify-center rounded-full bg-amber-400 px-6 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-400"
            >
              Send
            </button>
          </form>
        </div>
      </section>

      <aside className="flex w-full flex-col gap-6 rounded-3xl border border-white/10 bg-slate-900/30 px-6 py-8 shadow-2xl backdrop-blur md:max-w-sm">
        <div>
          <h2 className="font-display text-xl text-white">This Evening</h2>
          <p className="mt-2 text-sm text-slate-400">
            We&apos;re offering a six-course tasting and à la carte menu with
            peak spring ingredients: morels, ramp butter, and Hudson Valley lamb.
          </p>
        </div>
        <div className="space-y-3 text-sm text-slate-300">
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-amber-300">
              Hours
            </p>
            <p className="mt-1 font-medium text-slate-100">
              Dinner · 5:00 PM — 10:00 PM
            </p>
            <p className="text-xs text-slate-400">Bar opens at 4:30 PM</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-amber-300">
              Address
            </p>
            <p className="mt-1 font-medium text-slate-100">
              214 Lafayette Street, SoHo
            </p>
            <p className="text-xs text-slate-400">
              Private driver drop-off via Crosby Street entrance.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-amber-300">
              Dining Notes
            </p>
            <ul className="mt-2 space-y-1 text-xs text-slate-300">
              <li>• Vegetarian tasting available with 24-hours notice.</li>
              <li>• Parties larger than six, please connect with our concierge.</li>
              <li>• Celebrations welcome — ask Aurora for a bespoke moment.</li>
            </ul>
          </div>
        </div>
      </aside>
    </main>
  );
}
