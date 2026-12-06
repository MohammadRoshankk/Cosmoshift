"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import {
  AlertCircle,
  CheckCircle2,
  Keyboard,
  Mic,
  PhoneCall,
  PhoneOff,
  RotateCcw,
  Send,
  Volume2,
  X,
} from "lucide-react";
import { captureAttribution, generateEventId, trackMetaPixelEvent } from "@/lib/attribution";
import {
  GoogleGenAI,
  type LiveServerMessage,
  type Session,
} from "@google/genai";
import { downsampleTo16kPcmBase64, Pcm24kPlayer } from "@/lib/gemini-live-audio";
import {
  GEMINI_LIVE_CONNECT_CONFIG,
  VOICE_OFF_TOPIC_PATTERN,
} from "@/lib/gemini-live-config";

interface VoiceOrbModalProps {
  open: boolean;
  onClose: () => void;
}

type CallStage =
  | "idle"
  | "ask_business"
  | "ask_name"
  | "ask_email"
  | "confirm_email"
  | "ask_phone"
  | "summary"
  | "ended";

type AccentCode = "en-IN" | "en-AE" | "en-US";

interface TranscriptEntry {
  id: string;
  role: "agent" | "user";
  text: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const CALL_DURATION_SECONDS = 150; // 2 minutes 30 seconds

const OPENING_GREETING =
  "Hey! What's up, how are you doing? Thanks for hopping on with Cosmoshift. Tell me—what kind of business are you running?";

const OFF_TOPIC_PATTERN =
  /\b(python|javascript|java|c\+\+|html|css|sql|code|program|script|algorithm|weather|joke|poem|song|movie|recipe|capital of|who is the president|math|calculate|solve|translate)\b/i;

const PURE_GREETING_PATTERN =
  /^(hi|hello|hey|what'?s up|how are you( doing)?|good morning|good afternoon|good evening|i'?m (good|great|fine)|hi there|hello there|salam|assalamualaikum)([,!.\s]*(how are you( doing)?|what'?s up|i'?m (good|great|fine)))*[!.,?\s]*$/i;

const WORD_DIGITS_STRICT: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
};

const WORD_DIGITS_PHONE: Record<string, string> = {
  ...WORD_DIGITS_STRICT,
  oh: "0",
  o: "0",
};

const LETTER_HOMOPHONES: Record<string, string> = {
  ay: "a",
  eh: "a",
  be: "b",
  bee: "b",
  see: "c",
  sea: "c",
  dee: "d",
  ee: "e",
  ef: "f",
  eff: "f",
  gee: "g",
  aitch: "h",
  eye: "i",
  jay: "j",
  kay: "k",
  el: "l",
  em: "m",
  en: "n",
  oh: "o",
  owe: "o",
  pee: "p",
  pea: "p",
  queue: "q",
  cue: "q",
  are: "r",
  our: "r",
  ess: "s",
  tea: "t",
  tee: "t",
  you: "u",
  vee: "v",
  we: "v",
  ex: "x",
  why: "y",
  zed: "z",
  zee: "z",
};

function playReadyChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.07);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
    setTimeout(() => ctx.close().catch(() => {}), 200);
  } catch {
    // Ignore audio context chime errors
  }
}

function spokenWordsToDigits(text: string, allowOh = false): string {
  const dict = allowOh ? WORD_DIGITS_PHONE : WORD_DIGITS_STRICT;
  const tokens = text
    .toLowerCase()
    .replace(/[,]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if ((tok === "double" || tok === "triple") && i + 1 < tokens.length) {
      const next = tokens[i + 1];
      const d = dict[next] ?? (/^\d$/.test(next) ? next : null);
      if (d) {
        out.push(tok === "double" ? d + d : d + d + d);
        i++;
        continue;
      }
    }
    if (dict[tok] !== undefined) {
      out.push(dict[tok]);
    } else {
      out.push(tok);
    }
  }
  return out.join(" ");
}

/**
 * Decodes isolated letter-by-letter dictation when Web Speech outputs homophones
 * (e.g. "are oh and see v" -> "roancv", "r o h a n c v" -> "rohancv").
 */
function decodeSpelledLettersIfApplicable(text: string): string {
  const normalized = text.toLowerCase().replace(/\bdouble\s+u\b/g, "w");
  const tokens = normalized.split(/\s+/).filter(Boolean);
  if (tokens.length < 3) return text;

  const letterLikeCount = tokens.filter(
    (t) =>
      /^[a-z0-9]$/.test(t) ||
      LETTER_HOMOPHONES[t] !== undefined ||
      WORD_DIGITS_STRICT[t] !== undefined
  ).length;

  // Only decode if >= 65% of tokens look like spelled letters/digits
  if (letterLikeCount / tokens.length < 0.65) {
    return text;
  }

  return tokens
    .map((t) => {
      if (WORD_DIGITS_STRICT[t] !== undefined) return WORD_DIGITS_STRICT[t];
      if (LETTER_HOMOPHONES[t] !== undefined) return LETTER_HOMOPHONES[t];
      if (/^[a-z0-9._+-]+$/.test(t)) return t;
      return "";
    })
    .join("");
}

function getBusinessPitch(businessRaw: string): string {
  const b = businessRaw.toLowerCase();
  if (b.includes("real estate") || b.includes("property") || b.includes("broker")) {
    return "Oh nice! For real estate, we can automate portal and WhatsApp enquiries in English or Arabic, sync viewings straight into your CRM, plus AI voice receptionists, automated follow-ups, and custom property portals. To get you more info and connect you with our team, what's your name?";
  }
  if (b.includes("clinic") || b.includes("dental") || b.includes("health") || b.includes("medical")) {
    return "Awesome! For a clinic, we can automate 24/7 AI call and WhatsApp bookings, patient reminders, and 5-star Google reviews—plus billing sync, reporting, and custom patient portals. To get you more info and connect you with our team, what's your name?";
  }
  if (b.includes("salon") || b.includes("spa") || b.includes("beauty") || b.includes("aesthetic")) {
    return "Love that! For a salon or studio, we can turn Instagram and WhatsApp DMs into booked chairs 24/7, automate Google review requests, plus staff scheduling and loyalty apps. To get you more info and connect you with our team, what's your name?";
  }
  if (b.includes("ecom") || b.includes("shop") || b.includes("store") || b.includes("retail")) {
    return "Nice! For e-commerce, we can automate WhatsApp order support, abandoned cart recovery, and inventory or CRM sync—plus custom storefronts, invoicing, and repeat-buyer campaigns. To get you more info and connect you with our team, what's your name?";
  }
  if (b.includes("agency") || b.includes("consult") || b.includes("marketing") || b.includes("software")) {
    return "Got it! For an agency, we can automate lead qualification, CRM updates, and client onboarding—plus automated reporting, document processing, and custom client dashboards. To get you more info and connect you with our team, what's your name?";
  }
  return `Oh nice! For ${businessRaw.trim()}, we can automate your inbound leads, WhatsApp and CRM workflows, and follow-ups—plus AI voice receptionists, invoicing, document handling, and custom web or mobile tools. To get you more info and connect you with our team, what's your name?`;
}

function cleanSpokenName(raw: string): string {
  const cueSplit = raw.split(/\b(?:my name is|name is|i am|i'm|this is|call me)\b/i);
  const afterCue = cueSplit.length > 1 ? cueSplit[cueSplit.length - 1] : raw;

  const cleaned = afterCue
    .replace(/^[,.\s]+/, "")
    .replace(/^(hi|hello|hey|sure|yeah|yes|uh|um)[,.\s]+/gi, "")
    .replace(/\b(nice to meet you|from [a-z\s]+|and my email.*|and i run.*)$/i, "")
    .replace(/[.!?,]+$/g, "")
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean);
  return words.slice(0, 3).join(" ");
}

function extractSpokenEmail(raw: string): {
  email: string | null;
  partialLocal?: string;
} {
  const directMatch = raw.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
  if (directMatch) {
    return { email: directMatch[0].toLowerCase() };
  }

  let text = ` ${raw.toLowerCase()} `
    .replace(/\b(at the rate of|at the rate|at sign|at symbol)\b/g, " @ ")
    .replace(/\s+at\s+/g, " @ ")
    .replace(/\s+dot\s+/g, ".")
    .replace(/\s+underscore\s+/g, "_")
    .replace(/\s+(dash|hyphen)\s+/g, "-")
    .replace(/\bg\s*mail\b/g, "gmail")
    .replace(/\bgmail\s*\.?\s*(com|come|calm)\b/g, "gmail.com")
    .replace(/\byahoo\s*\.?\s*(com|come|calm)\b/g, "yahoo.com")
    .replace(/\boutlook\s*\.?\s*(com|come|calm)\b/g, "outlook.com")
    .replace(/\bhotmail\s*\.?\s*(com|come|calm)\b/g, "hotmail.com")
    .replace(/\bicloud\s*\.?\s*(com|come|calm)\b/g, "icloud.com")
    .replace(/\.(come|calm)\b/g, ".com");

  text = text.replace(
    /\b(you know|uh|um|basically|actually|please|confirm|thanks|thank you)\b/g,
    " "
  );

  // Explicit email-cue boundary ONLY (never split on standalone "is" / "like" / "as")
  text = text.replace(
    /\b(?:(?:this is|our company'?s?|my|the)\s+(?:gmail|email|e-mail|mail|name)\s*(?:id|address)?\s*(?:is|like|as|:)|(?:gmail|email|e-mail)\s*(?:id|address)?\s+(?:is|like|:)|send it to)\s+/g,
    " | "
  );

  let localRaw = "";
  let domainRaw = "";

  if (text.includes("@")) {
    const atIdx = text.indexOf("@");
    localRaw = text.slice(0, atIdx);
    domainRaw = text.slice(atIdx + 1);
  } else {
    const domainMatch = text.match(/([a-z0-9-]+\.(?:com|ae|ai|io|co|org|net))/i);
    if (domainMatch && domainMatch.index !== undefined) {
      localRaw = text.slice(0, domainMatch.index);
      domainRaw = domainMatch[1];
    } else if (/\bgmail\b/.test(text)) {
      const gIdx = text.lastIndexOf("gmail");
      localRaw = text.slice(0, gIdx);
      domainRaw = "gmail.com";
    } else {
      const seg = text.split("|").pop()?.trim() ?? "";
      const spelled = decodeSpelledLettersIfApplicable(seg);
      const candidate = spokenWordsToDigits(spelled)
        .replace(/\s+(this|that|my|gmail|email|like|is|id|so|then)\s+/gi, " ")
        .replace(/[^a-z0-9._+-]/g, "")
        .toLowerCase();
      return { email: null, partialLocal: candidate.length >= 2 ? candidate : undefined };
    }
  }

  const segments = localRaw.split("|");
  const candidateLocal = (segments[segments.length - 1] ?? "").trim();

  // Check if user spelled letters aloud before stripping conversational cue words
  const spelledOrRaw = decodeSpelledLettersIfApplicable(candidateLocal);
  const digitsFixed = spokenWordsToDigits(spelledOrRaw, false);

  const isAlreadyGlued = !digitsFixed.includes(" ");
  const filteredLocal = isAlreadyGlued
    ? digitsFixed
    : ` ${digitsFixed} `
        .replace(/\s+(this|that|my|gmail|email|like|is|id|so|then)\s+/gi, " ")
        .trim();

  const cleanedLocal = filteredLocal.replace(/[^a-z0-9._+-]/g, "").toLowerCase();

  let cleanedDomain = domainRaw
    .trim()
    .split(/\s+/)[0]
    ?.replace(/[^a-z0-9.-]/g, "")
    .replace(/\.+$/, "")
    .toLowerCase();

  if (cleanedDomain === "gmail") {
    cleanedDomain = "gmail.com";
  }

  if (!cleanedLocal || cleanedLocal.length < 2) {
    return { email: null };
  }

  if (["gmail", "email", "yahoo", "outlook", "hotmail"].includes(cleanedLocal)) {
    return { email: null };
  }

  if (!cleanedDomain || !cleanedDomain.includes(".")) {
    return { email: null, partialLocal: cleanedLocal };
  }

  const finalEmail = `${cleanedLocal}@${cleanedDomain}`;
  const valid = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(finalEmail);
  return valid ? { email: finalEmail } : { email: null };
}

function extractSpokenPhone(raw: string): string | null {
  const withDigits = spokenWordsToDigits(raw.replace(/\bplus\b/gi, "+"), true);
  const cleaned = withDigits.replace(/[^0-9+]/g, "");
  const digitsOnly = cleaned.replace(/\D/g, "");
  return digitsOnly.length >= 7 ? cleaned : null;
}

function spellEmailForVoice(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const spelledLocal = local
    .split("")
    .map((ch) => (ch === "." ? "dot" : ch === "_" ? "underscore" : ch === "-" ? "dash" : ch))
    .join(", ");
  const spokenDomain = domain.replace(/\./g, " dot ");
  return `${spelledLocal}, at ${spokenDomain}`;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function VoiceOrbModal({ open, onClose }: VoiceOrbModalProps) {
  const router = useRouter();
  const orbRef = useRef<HTMLDivElement | null>(null);
  const transcriptBoxRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const greetingBlobRef = useRef<Blob | null>(null);
  const abortTtsFetchRef = useRef<AbortController | null>(null);

  // Optional Groq Whisper MediaRecorder state
  const whisperStreamRef = useRef<MediaStream | null>(null);
  const whisperRecorderRef = useRef<MediaRecorder | null>(null);
  const whisperCtxRef = useRef<AudioContext | null>(null);
  const whisperRafRef = useRef<number>(0);

  // Gemini 3.8 Live session & audio refs
  const geminiActiveRef = useRef(false);
  const geminiSessionRef = useRef<Session | null>(null);
  const geminiPlayerRef = useRef<Pcm24kPlayer | null>(null);
  const geminiMicStreamRef = useRef<MediaStream | null>(null);
  const geminiMicCtxRef = useRef<AudioContext | null>(null);
  const geminiProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const geminiUserTurnIdRef = useRef<string | null>(null);
  const geminiAgentTurnIdRef = useRef<string | null>(null);
  const geminiUserUtteranceRef = useRef("");
  const geminiOffTopicStrikesRef = useRef(0);
  const geminiOffTopicBlockedTurnRef = useRef(false);

  const isSpeakingRef = useRef(false);
  const isListeningRef = useRef(false);
  const speakSessionIdRef = useRef(0);

  const spokenBufferRef = useRef("");
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSpokenTextRef = useRef("");

  const [stage, setStage] = useState<CallStage>("idle");
  const [secondsLeft, setSecondsLeft] = useState(CALL_DURATION_SECONDS);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [interimText, setInterimText] = useState("");
  const [textInput, setTextInput] = useState("");
  const [quickInput, setQuickInput] = useState("");
  const [listening, setListening] = useState(false);
  const [speakingUi, setSpeakingUi] = useState(false);
  const [micSupported, setMicSupported] = useState(true);
  const [audioWarning, setAudioWarning] = useState<string | null>(null);
  const [accent, setAccent] = useState<AccentCode>("en-IN");
  const [whisperEnabled, setWhisperEnabled] = useState(false);
  const [geminiEnabled, setGeminiEnabled] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [inAppBrowser, setInAppBrowser] = useState(false);

  // Collected lead fields (editable on Summary Card)
  const [businessVal, setBusinessVal] = useState("");
  const [nameVal, setNameVal] = useState("");
  const [emailVal, setEmailVal] = useState("");
  const [phoneVal, setPhoneVal] = useState("");
  const [savedToDb, setSavedToDb] = useState(false);

  const businessRef = useRef("");
  const nameRef = useRef("");
  const emailRef = useRef("");
  const pendingLocalRef = useRef<string | null>(null);
  const phoneRef = useRef("");
  const stageRef = useRef<CallStage>("idle");
  const accentRef = useRef<AccentCode>("en-IN");

  const updateStage = useCallback((next: CallStage) => {
    stageRef.current = next;
    setStage(next);
  }, []);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const stopWhisperRecorder = useCallback(() => {
    cancelAnimationFrame(whisperRafRef.current);
    if (whisperRecorderRef.current && whisperRecorderRef.current.state !== "inactive") {
      try {
        whisperRecorderRef.current.onstop = null;
        whisperRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    whisperRecorderRef.current = null;
    if (whisperStreamRef.current) {
      whisperStreamRef.current.getTracks().forEach((t) => t.stop());
      whisperStreamRef.current = null;
    }
    if (whisperCtxRef.current) {
      whisperCtxRef.current.close().catch(() => {});
      whisperCtxRef.current = null;
    }
    isListeningRef.current = false;
    setListening(false);
  }, []);

  const stopRecognitionOnly = useCallback(() => {
    clearSilenceTimer();
    spokenBufferRef.current = "";
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    stopWhisperRecorder();
    isListeningRef.current = false;
    setListening(false);
    setInterimText("");
  }, [clearSilenceTimer, stopWhisperRecorder]);

  const stopPlaybackOnly = useCallback(() => {
    speakSessionIdRef.current += 1;
    if (abortTtsFetchRef.current) {
      abortTtsFetchRef.current.abort();
      abortTtsFetchRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
      audioElRef.current.removeAttribute("src");
    }
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    isSpeakingRef.current = false;
    setSpeakingUi(false);
  }, []);

  const stopGeminiLive = useCallback(() => {
    geminiActiveRef.current = false;
    geminiUserTurnIdRef.current = null;
    geminiAgentTurnIdRef.current = null;
    geminiUserUtteranceRef.current = "";
    geminiOffTopicBlockedTurnRef.current = false;

    if (geminiProcessorRef.current) {
      try {
        geminiProcessorRef.current.onaudioprocess = null;
        geminiProcessorRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      geminiProcessorRef.current = null;
    }
    if (geminiMicCtxRef.current) {
      geminiMicCtxRef.current.close().catch(() => {});
      geminiMicCtxRef.current = null;
    }
    if (geminiMicStreamRef.current) {
      geminiMicStreamRef.current.getTracks().forEach((t) => t.stop());
      geminiMicStreamRef.current = null;
    }
    if (geminiSessionRef.current) {
      try {
        geminiSessionRef.current.close();
      } catch {
        // Ignore close errors
      }
      geminiSessionRef.current = null;
    }
    if (geminiPlayerRef.current) {
      geminiPlayerRef.current.dispose();
      geminiPlayerRef.current = null;
    }
  }, []);

  const stopAudioAndSpeech = useCallback(() => {
    stopGeminiLive();
    stopRecognitionOnly();
    stopPlaybackOnly();
  }, [stopGeminiLive, stopPlaybackOnly, stopRecognitionOnly]);

  const playBrowserSpeechBackup = useCallback((text: string, rate: number): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        resolve(false);
        return;
      }

      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }

      setTimeout(() => {
        if (synth.paused) synth.resume();
        const utt = new SpeechSynthesisUtterance(text);
        utt.rate = rate;
        utt.pitch = 1.0;

        let settled = false;
        const done = (ok: boolean) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(ok);
        };

        utt.onend = () => done(true);
        utt.onerror = () => done(false);

        const estMs = Math.max(3000, Math.round((text.length / (11 * rate)) * 1000) + 1500);
        const timer = setTimeout(() => done(false), estMs);

        synth.speak(utt);
      }, 60);
    });
  }, []);

  const playUtteranceChain = useCallback(
    async (parts: { text: string; rate: number }[], onComplete?: () => void) => {
      stopPlaybackOnly();
      const sessionId = ++speakSessionIdRef.current;
      isSpeakingRef.current = true;
      setSpeakingUi(true);

      const controller = new AbortController();
      abortTtsFetchRef.current = controller;

      try {
        for (const part of parts) {
          if (speakSessionIdRef.current !== sessionId) return;

          let playedViaNeural = false;
          try {
            let blob: Blob | null = null;
            if (part.text === OPENING_GREETING && greetingBlobRef.current) {
              blob = greetingBlobRef.current;
            } else {
              const res = await fetch("/api/tts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: part.text, rate: part.rate }),
                signal: controller.signal,
              });
              if (res.ok && speakSessionIdRef.current === sessionId) {
                blob = await res.blob();
              }
            }

            if (blob && blob.size > 0 && speakSessionIdRef.current === sessionId) {
              const url = URL.createObjectURL(blob);
              activeObjectUrlRef.current = url;

              const audio = audioElRef.current ?? new Audio();
              audioElRef.current = audio;

              await new Promise<void>((resolve) => {
                const finishPart = () => {
                  audio.onended = null;
                  audio.onerror = null;
                  if (activeObjectUrlRef.current === url) {
                    URL.revokeObjectURL(url);
                    activeObjectUrlRef.current = null;
                  }
                  resolve();
                };

                audio.onended = finishPart;
                audio.onerror = finishPart;
                audio.src = url;
                audio.play().then(
                  () => {
                    setAudioWarning(null);
                    playedViaNeural = true;
                  },
                  () => {
                    finishPart();
                  }
                );
              });
            }
          } catch {
            // Fall through to browser speech backup
          }

          if (!playedViaNeural && speakSessionIdRef.current === sessionId) {
            const ok = await playBrowserSpeechBackup(part.text, part.rate);
            if (!ok && speakSessionIdRef.current === sessionId) {
              setAudioWarning(
                "Audio playback was blocked or unavailable—read replies above or click Replay."
              );
            }
          }
        }
      } finally {
        if (speakSessionIdRef.current === sessionId) {
          setTimeout(() => {
            if (speakSessionIdRef.current === sessionId) {
              isSpeakingRef.current = false;
              setSpeakingUi(false);
              spokenBufferRef.current = "";
              onComplete?.();
            }
          }, 260);
        }
      }
    },
    [playBrowserSpeechBackup, stopPlaybackOnly]
  );

  const speak = useCallback(
    (
      text: string,
      onDone?: () => void,
      options?: { rate?: number; displayText?: string; skipTranscript?: boolean }
    ) => {
      // Clear any leftover partial buffer instead of tearing down continuous Web Speech mic
      clearSilenceTimer();
      spokenBufferRef.current = "";
      setInterimText("");
      lastSpokenTextRef.current = text;

      if (!options?.skipTranscript) {
        setTranscript((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}-${Math.random()}`,
            role: "agent",
            text: options?.displayText ?? text,
          },
        ]);
      }

      void playUtteranceChain([{ text, rate: options?.rate ?? 1.12 }], onDone);
    },
    [clearSilenceTimer, playUtteranceChain]
  );

  const speakSlowEmailConfirmation = useCallback(
    (email: string, introText: string, onDone?: () => void) => {
      const spelled = spellEmailForVoice(email);
      clearSilenceTimer();
      spokenBufferRef.current = "";
      setInterimText("");

      const transcriptLine = `${introText} ${email}? Say yes to confirm, or repeat it.`;
      lastSpokenTextRef.current = `${introText} ${spelled}. Say yes to confirm, or repeat your email.`;

      setTranscript((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}-${Math.random()}`,
          role: "agent",
          text: transcriptLine,
        },
      ]);

      void playUtteranceChain(
        [
          { text: introText, rate: 1.08 },
          { text: `${spelled}. Say yes to confirm, or repeat your email.`, rate: 0.88 },
        ],
        onDone
      );
    },
    [clearSilenceTimer, playUtteranceChain]
  );

  const endCall = useCallback(
    (closingMessage?: string) => {
      const hadGeminiProgress =
        geminiActiveRef.current &&
        Boolean(
          businessRef.current ||
            nameRef.current ||
            emailRef.current ||
            phoneRef.current
        );
      stopRecognitionOnly();
      if (hadGeminiProgress) {
        stopGeminiLive();
        updateStage("summary");
        return;
      }
      updateStage("ended");
      if (closingMessage) {
        speak(closingMessage);
      } else {
        stopAudioAndSpeech();
      }
    },
    [speak, stopAudioAndSpeech, stopGeminiLive, stopRecognitionOnly, updateStage]
  );

  const saveVoiceLead = useCallback(
    async (override?: { business?: string; name?: string; email?: string; phone?: string }) => {
      const eventId = generateEventId();
      const payload = {
        full_name: (override?.name ?? nameRef.current) || "Voice Caller",
        email: override?.email ?? emailRef.current,
        company: (override?.business ?? businessRef.current) || "Voice Inquiry",
        phone: (override?.phone ?? phoneRef.current) || "Voice Call",
        message: `Business: ${override?.business ?? businessRef.current}. Captured via 2.5-min Cosmoshift Voice Agent.`,
        consent: true,
        event_id: eventId,
        ...captureAttribution(),
      };
      try {
        const res = await fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          trackMetaPixelEvent("Lead", { content_name: "voice_agent_2m30" }, eventId);
          setSavedToDb(true);
        }
      } catch {
        // Non-blocking save
      }
    },
    []
  );

  /**
   * Groq Whisper recording loop (used automatically when GROQ_API_KEY is configured).
   */
  const startWhisperListening = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
    if (isSpeakingRef.current) return;

    const current = stageRef.current;
    if (current === "idle" || current === "summary" || current === "ended") return;

    stopWhisperRecorder();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      whisperStreamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      whisperRecorderRef.current = recorder;
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const ctx = new AudioContext();
      whisperCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);

      let heardSpeech = false;
      let silenceStartedAt = 0;
      const maxSilenceMs = current === "ask_email" || current === "ask_phone" ? 2200 : 1200;

      recorder.onstop = async () => {
        if (!heardSpeech || chunks.length === 0) return;
        const audioBlob = new Blob(chunks, { type: "audio/webm" });
        if (audioBlob.size < 1500) return;

        setTranscribing(true);
        try {
          const fd = new FormData();
          fd.append("audio", audioBlob, "speech.webm");
          fd.append(
            "prompt",
            `Stage: ${stageRef.current}. Cosmoshift Dubai. Business, name, gmail.com, phone.`
          );
          const res = await fetch("/api/stt", { method: "POST", body: fd });
          const data = await res.json();
          if (data?.text) {
            handleUserUtteranceRef.current(String(data.text));
          }
        } catch {
          // Non-blocking STT fallback
        } finally {
          setTranscribing(false);
        }
      };

      const checkSilence = () => {
        if (!whisperCtxRef.current || whisperRecorderRef.current?.state !== "recording") return;
        analyser.getByteTimeDomainData(buf);
        let sumSq = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / buf.length);

        if (rms > 0.025) {
          heardSpeech = true;
          silenceStartedAt = 0;
        } else if (heardSpeech) {
          if (!silenceStartedAt) silenceStartedAt = performance.now();
          if (performance.now() - silenceStartedAt >= maxSilenceMs) {
            stopWhisperRecorder();
            return;
          }
        }
        whisperRafRef.current = requestAnimationFrame(checkSilence);
      };

      recorder.start(250);
      isListeningRef.current = true;
      setListening(true);
      playReadyChime();
      whisperRafRef.current = requestAnimationFrame(checkSilence);
    } catch {
      setMicSupported(false);
    }
  }, [stopWhisperRecorder]);

  /**
   * Always-warm Web Speech API listener (zero cold-start word clipping across turns).
   */
  const startListeningLoop = useCallback(() => {
    if (typeof window === "undefined") return;

    const current = stageRef.current;
    if (current === "idle" || current === "summary" || current === "ended") return;

    if (whisperEnabled) {
      void startWhisperListening();
      return;
    }

    // Keep continuous Web Speech recognition warm without tearing it down between turns
    if (isListeningRef.current && recognitionRef.current) {
      playReadyChime();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setMicSupported(false);
      return;
    }

    stopRecognitionOnly();
    spokenBufferRef.current = "";

    const recognition = new Rec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = accentRef.current;
    recognitionRef.current = recognition;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let chunkFinal = "";
      let chunkInterim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const chunk = res?.[0]?.transcript ?? "";
        if (res.isFinal) {
          chunkFinal = `${chunkFinal} ${chunk}`.trim();
        } else {
          chunkInterim = `${chunkInterim} ${chunk}`.trim();
        }
      }

      const rawTurn = `${spokenBufferRef.current} ${chunkFinal} ${chunkInterim}`.trim();
      if (!rawTurn) return;

      if (isSpeakingRef.current) {
        const norm = (s: string) =>
          s
            .toLowerCase()
            .replace(/\bcosmo\s*shift\b/g, "cosmoshift")
            .replace(/[^a-z0-9\s]/g, " ")
            .split(/\s+/)
            .filter(Boolean);

        const heardWords = norm(`${chunkFinal} ${chunkInterim}`);
        const aiWordSet = new Set(norm(lastSpokenTextRef.current));
        const nonEchoWords = heardWords.filter((w) => !aiWordSet.has(w));
        const echoRatio = heardWords.length
          ? (heardWords.length - nonEchoWords.length) / heardWords.length
          : 1;

        if (echoRatio >= 0.45 || nonEchoWords.length < 3) {
          spokenBufferRef.current = "";
          return;
        }
        stopPlaybackOnly();
      }

      if (chunkFinal) {
        spokenBufferRef.current = `${spokenBufferRef.current} ${chunkFinal}`.trim();
      }
      const combinedPreview = `${spokenBufferRef.current} ${chunkInterim}`.trim();
      setInterimText(combinedPreview);

      const st = stageRef.current;
      // Give 2.5s on email & phone steps so letter-by-letter spelling isn't cut off
      const debounceMs = st === "ask_email" || st === "ask_phone" ? 2500 : 950;

      clearSilenceTimer();
      silenceTimerRef.current = setTimeout(() => {
        if (isSpeakingRef.current) return;
        const finalText = (spokenBufferRef.current || combinedPreview).trim();
        if (finalText) {
          spokenBufferRef.current = "";
          setInterimText("");
          handleUserUtteranceRef.current(finalText);
        }
      }, debounceMs);
    };

    recognition.onerror = (ev) => {
      isListeningRef.current = false;
      setListening(false);
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        setMicSupported(false);
      }
    };

    recognition.onend = () => {
      isListeningRef.current = false;
      setListening(false);
      const s = stageRef.current;
      if (s !== "idle" && s !== "summary" && s !== "ended" && !isSpeakingRef.current) {
        try {
          recognition.start();
          isListeningRef.current = true;
          setListening(true);
        } catch {
          // Ignore restart race
        }
      }
    };

    try {
      recognition.start();
      isListeningRef.current = true;
      setListening(true);
      playReadyChime();
    } catch {
      isListeningRef.current = false;
      setListening(false);
    }
  }, [
    clearSilenceTimer,
    startWhisperListening,
    stopPlaybackOnly,
    stopRecognitionOnly,
    whisperEnabled,
  ]);

  const handleUserUtterance = useCallback(
    async (rawInput: string) => {
      const text = rawInput.trim();
      if (!text) return;

      const currentStage = stageRef.current;
      if (currentStage === "idle" || currentStage === "summary" || currentStage === "ended") {
        return;
      }

      setQuickInput("");
      setTranscript((prev) => [
        ...prev,
        { id: `u-${Date.now()}-${Math.random()}`, role: "user", text },
      ]);

      // Strict Business-Only Guardrail
      if (OFF_TOPIC_PATTERN.test(text)) {
        const repeatPrompt =
          currentStage === "ask_business"
            ? "I'm not able to answer that particular question—I'm here specifically to help automate your business. What kind of business are you running?"
            : currentStage === "ask_name"
            ? "I'm not able to answer that—I'm focused on automating your business pipeline. Could you share your name?"
            : currentStage === "ask_email" || currentStage === "confirm_email"
            ? "I'm not able to answer that—I'm focused on automating your business pipeline. What is your email ID?"
            : "I'm not able to answer that—please share your phone or WhatsApp number so our team can reach out.";
        speak(repeatPrompt, () => startListeningLoop());
        return;
      }

      if (currentStage === "ask_business") {
        if (PURE_GREETING_PATTERN.test(text)) {
          speak(
            "Hey, doing great! Thanks for asking. So tell me—what kind of business are you running right now?",
            () => startListeningLoop()
          );
          return;
        }

        businessRef.current = text;
        setBusinessVal(text);
        let pitch = getBusinessPitch(text);
        try {
          const aiRes = await fetch("/api/ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text }),
          });
          if (aiRes.ok) {
            const aiData = await aiRes.json();
            if (aiData?.offTopic && aiData?.reply) {
              speak(aiData.reply, () => startListeningLoop());
              return;
            }
            if (aiData?.reply) {
              pitch = aiData.reply;
            }
          }
        } catch {
          // Fall back seamlessly to local pitch
        }
        updateStage("ask_name");
        speak(pitch, () => startListeningLoop());
        return;
      }

      if (currentStage === "ask_name") {
        const cleaned = cleanSpokenName(text) || text;
        nameRef.current = cleaned;
        setNameVal(cleaned);
        pendingLocalRef.current = null;
        updateStage("ask_email");
        speak(
          `Awesome, ${cleaned}! What's your email ID? You can say it aloud or type it right in the quick email box below.`,
          () => startListeningLoop()
        );
        return;
      }

      if (currentStage === "ask_email") {
        if (pendingLocalRef.current) {
          const lower = text.toLowerCase();
          if (/\b(yes|yeah|yep|correct|gmail|yes gmail)\b/.test(lower)) {
            const completed = `${pendingLocalRef.current}@gmail.com`;
            pendingLocalRef.current = null;
            emailRef.current = completed;
            setEmailVal(completed);
            updateStage("confirm_email");
            speakSlowEmailConfirmation(
              completed,
              "Awesome. Just to make sure I got that right, is your email",
              () => startListeningLoop()
            );
            return;
          }
          pendingLocalRef.current = null;
        }

        const { email, partialLocal } = extractSpokenEmail(text);
        if (!email) {
          if (partialLocal) {
            pendingLocalRef.current = partialLocal;
            speak(
              `I caught ${partialLocal}. Is that at gmail dot com? Say yes, or type your email below.`,
              () => startListeningLoop()
            );
          } else {
            speak(
              "Sorry, I didn't catch the username before gmail.com. You can say it again or type it quickly in the email box below.",
              () => startListeningLoop()
            );
          }
          return;
        }

        pendingLocalRef.current = null;
        emailRef.current = email;
        setEmailVal(email);
        updateStage("confirm_email");
        speakSlowEmailConfirmation(
          email,
          "Got it. Just to make sure I heard that right, is your email",
          () => startListeningLoop()
        );
        return;
      }

      if (currentStage === "confirm_email") {
        const lower = text.toLowerCase();
        const isYes = /\b(yes|yeah|yep|correct|confirm|right|sure|ok|okay|good)\b/.test(lower);

        if (isYes) {
          updateStage("ask_phone");
          speak(
            "Perfect! And what's your WhatsApp or phone number so our Dubai team can ping you?",
            () => startListeningLoop()
          );
          return;
        }

        const { email: retryEmail } = extractSpokenEmail(text);
        if (retryEmail) {
          emailRef.current = retryEmail;
          setEmailVal(retryEmail);
          speakSlowEmailConfirmation(
            retryEmail,
            "Got it, let me read that back slowly. Is it",
            () => startListeningLoop()
          );
        } else {
          updateStage("ask_email");
          speak("No problem. Please say or type your email address below.", () =>
            startListeningLoop()
          );
        }
        return;
      }

      if (currentStage === "ask_phone") {
        const parsedPhone = extractSpokenPhone(text);
        if (!parsedPhone) {
          speak(
            "I didn't catch enough digits for a phone number. Please say or type your WhatsApp number below.",
            () => startListeningLoop()
          );
          return;
        }
        phoneRef.current = parsedPhone;
        setPhoneVal(parsedPhone);
        stopRecognitionOnly();
        updateStage("summary");
        await saveVoiceLead({ phone: parsedPhone });
        speak(
          `Thank you, ${nameRef.current}. I've prepared a summary of our conversation on your screen and saved your details. Feel free to edit anything or proceed to pick a calendar slot.`
        );
      }
    },
    [
      saveVoiceLead,
      speak,
      speakSlowEmailConfirmation,
      startListeningLoop,
      stopRecognitionOnly,
      updateStage,
    ]
  );

  const handleUserUtteranceRef = useRef(handleUserUtterance);
  handleUserUtteranceRef.current = handleUserUtterance;

  function unlockAudioElementOnClick() {
    if (typeof window === "undefined") return;
    if (!audioElRef.current) {
      audioElRef.current = new Audio();
    }
    const audio = audioElRef.current;
    audio.src =
      "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
    audio.play().catch(() => {});
  }

  function upsertStreamingTranscript(
    role: "user" | "agent",
    delta: string,
    turnIdRef: React.MutableRefObject<string | null>
  ) {
    if (!delta) return;
    if (!turnIdRef.current) {
      const id = `gem-${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      turnIdRef.current = id;
      setTranscript((prev) => [...prev, { id, role, text: delta.trimStart() }]);
    } else {
      const targetId = turnIdRef.current;
      setTranscript((prev) =>
        prev.map((item) =>
          item.id === targetId ? { ...item, text: item.text + delta } : item
        )
      );
    }
  }

  async function startGeminiLiveCall(preUnlockedPlayer?: Pcm24kPlayer): Promise<boolean> {
    try {
      const player =
        preUnlockedPlayer ??
        new Pcm24kPlayer((speaking) => {
          isSpeakingRef.current = speaking;
          setSpeakingUi(speaking);
        });
      geminiPlayerRef.current = player;

      const tokenRes = await fetch("/api/gemini-live", { method: "POST" });
      if (!tokenRes.ok) {
        player.dispose();
        if (geminiPlayerRef.current === player) geminiPlayerRef.current = null;
        return false;
      }
      const { token, model } = (await tokenRes.json()) as {
        token?: string;
        model?: string;
      };
      if (!token || !model) {
        player.dispose();
        if (geminiPlayerRef.current === player) geminiPlayerRef.current = null;
        return false;
      }

      setGeminiEnabled(true);

      const ai = new GoogleGenAI({
        apiKey: token,
        httpOptions: { apiVersion: "v1alpha" },
      });

      geminiOffTopicStrikesRef.current = 0;
      geminiOffTopicBlockedTurnRef.current = false;
      geminiUserUtteranceRef.current = "";

      let sessionRefLocal: Session | null = null;

      const handleFirewallViolation = () => {
        geminiPlayerRef.current?.clear();
        geminiAgentTurnIdRef.current = null;
        geminiOffTopicStrikesRef.current += 1;
        if (geminiOffTopicStrikesRef.current >= 2) {
          stopGeminiLive();
          updateStage("ended");
          setAudioWarning(
            "Call ended: this voice agent only supports Cosmoshift business automation inquiries."
          );
          return;
        }
        setAudioWarning(
          "Off-topic request blocked—this agent only covers business automation."
        );
        sessionRefLocal?.sendClientContent({
          turns: [
            {
              role: "user",
              parts: [
                {
                  text: "[SYSTEM FIREWALL] Off-topic request detected (code/general question). Refuse in one short sentence without answering it, and ask what business workflow they want to automate.",
                },
              ],
            },
          ],
          turnComplete: true,
        });
      };

      const session = await ai.live.connect({
        model,
        config: GEMINI_LIVE_CONNECT_CONFIG,
        callbacks: {
          onopen: () => {
            geminiActiveRef.current = true;
            updateStage("ask_business");
            playReadyChime();
          },
          onmessage: async (msg: LiveServerMessage) => {
            if (!geminiActiveRef.current) return;

            if (msg.serverContent?.interrupted) {
              geminiPlayerRef.current?.clear();
              geminiAgentTurnIdRef.current = null;
            }

            const inText = msg.serverContent?.inputTranscription?.text;
            if (inText) {
              geminiAgentTurnIdRef.current = null;
              geminiUserUtteranceRef.current += inText;
              upsertStreamingTranscript("user", inText, geminiUserTurnIdRef);
              if (
                !geminiOffTopicBlockedTurnRef.current &&
                VOICE_OFF_TOPIC_PATTERN.test(geminiUserUtteranceRef.current)
              ) {
                geminiOffTopicBlockedTurnRef.current = true;
                handleFirewallViolation();
                return;
              }
            }

            const outText = msg.serverContent?.outputTranscription?.text;
            if (outText) {
              geminiUserTurnIdRef.current = null;
              geminiUserUtteranceRef.current = "";
              geminiOffTopicBlockedTurnRef.current = false;
              upsertStreamingTranscript("agent", outText, geminiAgentTurnIdRef);
            }

            const parts = msg.serverContent?.modelTurn?.parts;
            if (parts) {
              for (const part of parts) {
                if (part.inlineData?.data) {
                  geminiPlayerRef.current?.enqueueBase64Pcm(part.inlineData.data);
                }
              }
            }

            if (msg.serverContent?.turnComplete) {
              geminiUserTurnIdRef.current = null;
              geminiAgentTurnIdRef.current = null;
              geminiUserUtteranceRef.current = "";
              geminiOffTopicBlockedTurnRef.current = false;
            }

            const functionCalls = msg.toolCall?.functionCalls;
            if (functionCalls && functionCalls.length > 0) {
              const responses = [];
              for (const fc of functionCalls) {
                if (fc.name === "set_call_stage") {
                  const args = (fc.args ?? {}) as Record<string, unknown>;
                  const nextStage = String(args.stage ?? "") as CallStage;
                  if (args.business) {
                    const b = String(args.business).trim();
                    if (b) {
                      businessRef.current = b;
                      setBusinessVal(b);
                    }
                  }
                  if (args.name) {
                    const n = String(args.name).trim();
                    if (n) {
                      nameRef.current = n;
                      setNameVal(n);
                    }
                  }
                  if (args.email) {
                    const em = String(args.email).trim();
                    if (em) {
                      emailRef.current = em;
                      setEmailVal(em);
                    }
                  }
                  if (args.phone) {
                    const ph = String(args.phone).trim();
                    if (ph) {
                      phoneRef.current = ph;
                      setPhoneVal(ph);
                    }
                  }
                  if (
                    nextStage === "ask_business" ||
                    nextStage === "ask_name" ||
                    nextStage === "ask_email" ||
                    nextStage === "confirm_email" ||
                    nextStage === "ask_phone"
                  ) {
                    updateStage(nextStage);
                  }
                  responses.push({
                    id: fc.id,
                    name: fc.name,
                    response: { ok: true, stage: nextStage },
                  });
                } else if (fc.name === "save_lead") {
                  const args = (fc.args ?? {}) as Record<string, unknown>;
                  const biz = String(args.business ?? "").trim() || businessRef.current || "Voice Inquiry";
                  const nm = String(args.name ?? "").trim() || nameRef.current || "Voice Caller";
                  const em = String(args.email ?? "").trim() || emailRef.current;
                  const ph = String(args.phone ?? "").trim() || phoneRef.current || "Not provided";

                  businessRef.current = biz;
                  nameRef.current = nm;
                  emailRef.current = em;
                  phoneRef.current = ph;
                  setBusinessVal(biz);
                  setNameVal(nm);
                  setEmailVal(em);
                  setPhoneVal(ph);

                  await saveVoiceLead({
                    business: biz,
                    name: nm,
                    email: em,
                    phone: ph,
                  });

                  responses.push({
                    id: fc.id,
                    name: fc.name,
                    response: { ok: true, saved: true },
                  });

                  if (em) {
                    setTimeout(() => {
                      if (geminiActiveRef.current) {
                        stopGeminiLive();
                        updateStage("summary");
                      }
                    }, 4500);
                  }
                }
              }
              if (responses.length > 0 && sessionRefLocal) {
                sessionRefLocal.sendToolResponse({ functionResponses: responses });
              }
            }
          },
          onerror: () => {
            if (geminiActiveRef.current) {
              setAudioWarning("Voice connection interrupted. You can type below or restart.");
            }
          },
          onclose: () => {
            geminiActiveRef.current = false;
            setListening(false);
          },
        },
      });

      sessionRefLocal = session;
      geminiSessionRef.current = session;
      geminiActiveRef.current = true;

      // Start streaming 16kHz PCM microphone audio
      if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
          geminiMicStreamRef.current = stream;

          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext })
              .webkitAudioContext;
          if (AudioCtx) {
            const micCtx = new AudioCtx();
            geminiMicCtxRef.current = micCtx;
            const source = micCtx.createMediaStreamSource(stream);
            const processor = micCtx.createScriptProcessor(2048, 1, 1);
            geminiProcessorRef.current = processor;

            processor.onaudioprocess = (ev) => {
              if (!geminiActiveRef.current || !geminiSessionRef.current) return;
              const input = ev.inputBuffer.getChannelData(0);
              const base64Pcm = downsampleTo16kPcmBase64(input, micCtx.sampleRate);
              geminiSessionRef.current.sendRealtimeInput({
                audio: {
                  data: base64Pcm,
                  mimeType: "audio/pcm;rate=16000",
                },
              });
            };

            source.connect(processor);
            processor.connect(micCtx.destination);
            setListening(true);
            isListeningRef.current = true;
          }
        } catch {
          setMicSupported(false);
          setAudioWarning("Microphone blocked—type your replies below.");
        }
      }

      // Prompt the model to deliver its opening greeting immediately
      session.sendClientContent({
        turns: [
          {
            role: "user",
            parts: [
              {
                text: "Start the call now with your brief greeting, AI disclosure, and ask what kind of business they run.",
              },
            ],
          },
        ],
        turnComplete: true,
      });

      return true;
    } catch {
      stopGeminiLive();
      return false;
    }
  }

  async function startCall() {
    stopAudioAndSpeech();
    businessRef.current = "";
    nameRef.current = "";
    emailRef.current = "";
    pendingLocalRef.current = null;
    phoneRef.current = "";
    setBusinessVal("");
    setNameVal("");
    setEmailVal("");
    setPhoneVal("");
    setQuickInput("");
    setSavedToDb(false);
    setAudioWarning(null);
    setTranscript([]);
    setInterimText("");
    setSecondsLeft(CALL_DURATION_SECONDS);

    unlockAudioElementOnClick();

    // Synchronously unlock Web Audio inside the click gesture before any await
    const unlockedPlayer = new Pcm24kPlayer((speaking) => {
      isSpeakingRef.current = speaking;
      setSpeakingUi(speaking);
    });
    unlockedPlayer.unlock();

    const ok = await startGeminiLiveCall(unlockedPlayer);
    if (ok) return;

    // Request mic permission upfront BEFORE the AI speaks (legacy fallback)
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      try {
        const permStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        permStream.getTracks().forEach((t) => t.stop());
      } catch {
        setMicSupported(false);
      }
    }

    updateStage("ask_business");
    speak(OPENING_GREETING, () => startListeningLoop());
  }

  function handleInterruptAndListen() {
    if (geminiActiveRef.current) {
      geminiPlayerRef.current?.clear();
      return;
    }
    stopPlaybackOnly();
    startListeningLoop();
  }

  function handleAccentChange(next: AccentCode) {
    setAccent(next);
    accentRef.current = next;
    if (!whisperEnabled && isListeningRef.current) {
      stopRecognitionOnly();
      setTimeout(() => startListeningLoop(), 100);
    }
  }

  // Check if Groq Whisper is configured + pre-fetch opening greeting audio when modal opens
  useEffect(() => {
    if (!open) return;
    let active = true;

    if (typeof navigator !== "undefined") {
      if (/FBAN|FBAV|Instagram|Messenger/i.test(navigator.userAgent)) {
        setInAppBrowser(true);
      }
    }

    fetch("/api/gemini-live")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.configured) {
          setGeminiEnabled(true);
        }
      })
      .catch(() => {});

    fetch("/api/stt")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.configured) {
          setWhisperEnabled(true);
        }
      })
      .catch(() => {});

    if (!greetingBlobRef.current) {
      fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: OPENING_GREETING, rate: 1.12 }),
      })
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => {
          if (active && blob && blob.size > 0) {
            greetingBlobRef.current = blob;
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [open]);

  // 2:30 (150s) automatic call countdown
  useEffect(() => {
    if (stage === "idle" || stage === "ended" || stage === "summary") return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          endCall(
            "Our two and a half minute session has ended. Thank you for speaking with Cosmoshift!"
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [endCall, stage]);

  // Reset cleanly when modal closes or unmounts
  useEffect(() => {
    if (!open) {
      stopAudioAndSpeech();
      updateStage("idle");
      setSecondsLeft(CALL_DURATION_SECONDS);
    }
  }, [open, stopAudioAndSpeech, updateStage]);

  useEffect(() => {
    return () => {
      stopAudioAndSpeech();
    };
  }, [stopAudioAndSpeech]);

  // Auto-scroll transcript container
  useEffect(() => {
    const el = transcriptBoxRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [transcript, interimText, stage]);

  // Smooth, Perfectly Round WebGL2 Shader Orb
  useEffect(() => {
    if (!open || !orbRef.current) return;
    const container = orbRef.current;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }

    const size = Math.min(container.clientWidth || 160, 160);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(size, size);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const uniforms = {
      u_time: { value: 0 },
      u_active: { value: 0.15 },
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float u_time;
        uniform float u_active;
        varying vec2 vUv;

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float d = length(p);
          float angle = atan(p.y, p.x);

          float breathe = sin(u_time * 2.0) * (0.012 + 0.018 * u_active);
          float ringRadius = 0.58 + breathe;

          float ring = exp(-pow(abs(d - ringRadius) * 18.0, 2.0));
          float halo = exp(-pow(abs(d - ringRadius) * 4.5, 2.0)) * (0.42 + 0.25 * u_active);
          float inner = smoothstep(0.56, 0.0, d) * (0.16 + 0.14 * u_active);

          vec3 emerald = vec3(0.086, 0.78, 0.518);
          vec3 lime = vec3(0.863, 0.949, 0.388);
          vec3 cyan = vec3(0.22, 0.74, 0.97);

          float sweep = 0.5 + 0.5 * sin(angle + u_time * 0.9);
          vec3 col = mix(emerald, lime, sweep);
          col = mix(col, cyan, 0.18 * (0.5 + 0.5 * cos(angle - u_time * 0.6)));

          float alpha = clamp(ring + halo + inner, 0.0, 1.0) * smoothstep(1.0, 0.86, d);
          gl_FragColor = vec4(col * (ring * 1.35 + halo + inner), alpha);
        }
      `,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(quad);

    let frameId = 0;
    const startTime = performance.now();

    function renderLoop() {
      frameId = requestAnimationFrame(renderLoop);
      const t = (performance.now() - startTime) * 0.001;
      uniforms.u_time.value = t;
      const targetActive = isSpeakingRef.current
        ? 0.85
        : isListeningRef.current
        ? 0.45
        : 0.15;
      uniforms.u_active.value += (targetActive - uniforms.u_active.value) * 0.06;
      renderer?.render(scene, camera);
    }

    renderLoop();

    return () => {
      cancelAnimationFrame(frameId);
      material.dispose();
      quad.geometry.dispose();
      renderer?.dispose();
    };
  }, [open]);

  if (!open) return null;

  const isCallActive = stage !== "idle" && stage !== "ended" && stage !== "summary";
  const showQuickTypeCard =
    stage === "ask_email" || stage === "confirm_email" || stage === "ask_phone";

  async function handleSaveSummaryAndProceed() {
    businessRef.current = businessVal;
    nameRef.current = nameVal;
    emailRef.current = emailVal;
    phoneRef.current = phoneVal;
    await saveVoiceLead({
      business: businessVal,
      name: nameVal,
      email: emailVal,
      phone: phoneVal,
    });
    stopAudioAndSpeech();
    onClose();
    const params = new URLSearchParams();
    if (nameVal) params.set("name", nameVal);
    if (emailVal) params.set("email", emailVal);
    if (phoneVal) params.set("phone", phoneVal);
    if (businessVal) {
      params.set("company", businessVal);
      params.set("notes", `Automating ${businessVal} (via Cosmoshift Voice Agent)`);
    }
    const qs = params.toString();
    router.push(qs ? `/book?${qs}` : "/book");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050811]/95 p-4 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="Cosmoshift 2.5-Minute Voice Agent"
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0D1117] p-4 text-white shadow-2xl sm:p-7">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#16C784]/35 bg-[#16C784]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#16C784]">
              <span
                className={`h-1.5 w-1.5 rounded-full bg-[#16C784] ${
                  isCallActive ? "animate-pulse" : ""
                }`}
              />
              {stage === "summary"
                ? "Summary"
                : isCallActive
                ? "Live Call"
                : "Voice Agent"}
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs text-[#DCF263]">
              {formatTimer(secondsLeft)} / 02:30
            </span>
          </div>

          <div className="flex items-center gap-2">
            {geminiEnabled || whisperEnabled ? (
              <span className="rounded-full border border-[#16C784]/40 bg-[#16C784]/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#16C784]">
                Cosmoshift AI
              </span>
            ) : (
              <div className="inline-flex rounded-full border border-white/10 bg-white/5 p-0.5 text-[10px] font-semibold">
                {(["en-IN", "en-AE", "en-US"] as AccentCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleAccentChange(code)}
                    className={`rounded-full px-2 py-0.5 ${
                      accent === code ? "bg-[#DCF263] text-[#0D1117]" : "text-[#94A3B8]"
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                stopAudioAndSpeech();
                onClose();
              }}
              aria-label="Close voice agent"
              className="cs-transition rounded-full border border-white/10 p-1.5 text-[#94A3B8] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Heading + Calm Round Orb */}
        <div className="mt-2 flex flex-col items-center text-center">
          <h2 className="font-display text-lg font-bold text-white sm:text-xl">
            Cosmoshift &middot; Business Automation Voice Agent
          </h2>
          <p className="mt-0.5 text-[11px] text-[#94A3B8]">
            Free 2.5-min AI call &middot; Cosmoshift AI &middot; Business workflows only
          </p>

          {stage !== "summary" ? (
            <div className="my-1.5 flex h-[155px] w-[155px] items-center justify-center">
              <div ref={orbRef} className="flex items-center justify-center" />
            </div>
          ) : null}
        </div>

        {audioWarning ? (
          <div className="mb-2 flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[11px] text-amber-200">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{audioWarning}</span>
          </div>
        ) : null}

        {inAppBrowser && !micSupported ? (
          <div className="mb-2 flex items-center gap-2 rounded-xl border border-[#DCF263]/30 bg-[#DCF263]/10 px-3 py-2 text-[11px] text-[#DCF263]">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>
              In-app browser detected—type replies below or tap &ldquo;Open in Browser&rdquo; for
              hands-free mic access.
            </span>
          </div>
        ) : null}

        {/* Editable Summary Card */}
        {stage === "summary" ? (
          <div className="mt-2 space-y-4 overflow-y-auto">
            <div className="rounded-2xl border border-[#16C784]/35 bg-[#050811] p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[#16C784]">
                  Review &amp; Edit Your Details
                </p>
                {savedToDb ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#DCF263]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Saved to Cosmoshift
                  </span>
                ) : null}
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div>
                  <label htmlFor="sum-business" className="text-[#94A3B8]">
                    Business
                  </label>
                  <input
                    id="sum-business"
                    type="text"
                    value={businessVal}
                    onChange={(e) => setBusinessVal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#0D1117] px-3 py-2 text-xs font-semibold text-white focus:border-[#DCF263] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sum-name" className="text-[#94A3B8]">
                    Name
                  </label>
                  <input
                    id="sum-name"
                    type="text"
                    value={nameVal}
                    onChange={(e) => setNameVal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#0D1117] px-3 py-2 text-xs font-semibold text-white focus:border-[#DCF263] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sum-email" className="text-[#94A3B8]">
                    Email
                  </label>
                  <input
                    id="sum-email"
                    type="email"
                    value={emailVal}
                    onChange={(e) => setEmailVal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#0D1117] px-3 py-2 text-xs font-semibold text-[#DCF263] focus:border-[#DCF263] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sum-phone" className="text-[#94A3B8]">
                    Phone / WhatsApp
                  </label>
                  <input
                    id="sum-phone"
                    type="tel"
                    value={phoneVal}
                    onChange={(e) => setPhoneVal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#0D1117] px-3 py-2 text-xs font-semibold text-white focus:border-[#DCF263] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="max-h-40 space-y-2 overflow-y-auto rounded-2xl border border-white/10 bg-[#050811] p-4 text-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Conversation Log
              </p>
              {transcript.map((item) => (
                <p
                  key={item.id}
                  className={item.role === "user" ? "text-[#DCF263]" : "text-slate-300"}
                >
                  <strong>{item.role === "user" ? "You:" : "Cosmoshift:"}</strong> {item.text}
                </p>
              ))}
            </div>
          </div>
        ) : (
          /* Live Transcript Box */
          <div
            ref={transcriptBoxRef}
            className="flex-1 space-y-2.5 overflow-y-auto rounded-2xl border border-white/10 bg-[#050811] p-4 text-xs"
          >
            {transcript.length === 0 ? (
              <p className="text-center text-[#94A3B8]">
                Click <strong className="text-white">Start 2:30 Voice Call</strong> below. Greet
                the agent or explain the business you run—it will wait until you finish speaking.
              </p>
            ) : (
              transcript.map((item) => (
                <div
                  key={item.id}
                  className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2 leading-relaxed ${
                      item.role === "user"
                        ? "bg-[#DCF263] font-medium text-[#0D1117]"
                        : "border border-white/10 bg-[#0D1117] text-slate-200"
                    }`}
                  >
                    {item.text}
                  </div>
                </div>
              ))
            )}

            {stage === "confirm_email" && emailVal ? (
              <div className="flex justify-start">
                <button
                  type="button"
                  onClick={() => {
                    if (geminiActiveRef.current && geminiSessionRef.current) {
                      setTranscript((prev) => [
                        ...prev,
                        { id: `u-conf-${Date.now()}`, role: "user", text: "Yes, that email is exact." },
                      ]);
                      geminiSessionRef.current.sendClientContent({
                        turns: [{ role: "user", parts: [{ text: `Yes, ${emailVal} is exact.` }] }],
                        turnComplete: true,
                      });
                      return;
                    }
                    void handleUserUtterance("yes");
                  }}
                  className="cs-transition rounded-full border border-[#16C784]/50 bg-[#16C784]/15 px-3.5 py-1.5 text-[11px] font-semibold text-[#16C784] hover:bg-[#16C784]/25"
                >
                  Confirm {emailVal} &rarr;
                </button>
              </div>
            ) : null}

            {interimText ? (
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-xl border border-[#DCF263]/30 bg-[#DCF263]/10 px-3.5 py-2 italic text-[#DCF263]">
                  {interimText}...
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* Hybrid Quick-Type Email / Phone Bar (100% Exact Backup) */}
        {showQuickTypeCard ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickInput.trim()) return;
              const val = quickInput.trim();
              setQuickInput("");
              clearSilenceTimer();
              spokenBufferRef.current = "";
              setInterimText("");
              if (geminiActiveRef.current && geminiSessionRef.current) {
                if (stageRef.current === "ask_phone") {
                  phoneRef.current = val;
                  setPhoneVal(val);
                } else {
                  emailRef.current = val;
                  setEmailVal(val);
                }
                setTranscript((prev) => [
                  ...prev,
                  { id: `u-qt-${Date.now()}`, role: "user", text: val },
                ]);
                geminiSessionRef.current.sendClientContent({
                  turns: [{ role: "user", parts: [{ text: val }] }],
                  turnComplete: true,
                });
                return;
              }
              void handleUserUtterance(val);
            }}
            className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#DCF263]/45 bg-[#DCF263]/10 px-3 py-2"
          >
            <Keyboard className="h-4 w-4 shrink-0 text-[#DCF263]" />
            <input
              id="voice-quick-type"
              name="voice_quick_type"
              type={stage === "ask_phone" ? "tel" : "email"}
              autoFocus
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder={
                stage === "ask_phone"
                  ? "Quick-type WhatsApp (e.g. +971 56 747 4001) or speak..."
                  : "Quick-type email (100% exact, e.g. name@gmail.com) or speak..."
              }
              className="flex-1 bg-transparent text-base font-medium text-white placeholder:text-[#DCF263]/65 focus:outline-none sm:text-xs"
            />
            <button
              type="submit"
              className="cs-transition rounded-lg bg-[#DCF263] px-3 py-1.5 text-[11px] font-bold text-[#0D1117] hover:bg-[#CFE650]"
            >
              Submit
            </button>
          </form>
        ) : null}

        {/* Text Fallback + Manual Send during active call */}
        {isCallActive ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = (textInput || interimText || spokenBufferRef.current).trim();
              if (!val) return;
              setTextInput("");
              setInterimText("");
              clearSilenceTimer();
              spokenBufferRef.current = "";
              if (geminiActiveRef.current && geminiSessionRef.current) {
                geminiUserTurnIdRef.current = null;
                setTranscript((prev) => [
                  ...prev,
                  { id: `u-txt-${Date.now()}`, role: "user", text: val },
                ]);
                if (VOICE_OFF_TOPIC_PATTERN.test(val)) {
                  geminiPlayerRef.current?.clear();
                  geminiOffTopicStrikesRef.current += 1;
                  if (geminiOffTopicStrikesRef.current >= 2) {
                    stopGeminiLive();
                    updateStage("ended");
                    setAudioWarning(
                      "Call ended: this voice agent only supports Cosmoshift business automation inquiries."
                    );
                    return;
                  }
                  setAudioWarning(
                    "Off-topic request blocked—this agent only covers business automation."
                  );
                  geminiSessionRef.current.sendClientContent({
                    turns: [
                      {
                        role: "user",
                        parts: [
                          {
                            text: "[SYSTEM FIREWALL] Off-topic request detected (code/general question). Refuse in one short sentence without answering it, and ask what business workflow they want to automate.",
                          },
                        ],
                      },
                    ],
                    turnComplete: true,
                  });
                  return;
                }
                geminiSessionRef.current.sendClientContent({
                  turns: [{ role: "user", parts: [{ text: val }] }],
                  turnComplete: true,
                });
                return;
              }
              void handleUserUtterance(val);
            }}
            className="mt-2.5 flex items-center gap-2 rounded-xl border border-white/15 bg-[#050811] px-3 py-2"
          >
            <input
              id="voice-fallback-input"
              name="voice_fallback_input"
              aria-label="Type your reply or send when finished speaking"
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={
                transcribing
                  ? "Listening with Cosmoshift AI..."
                  : listening
                  ? "Speak freely or type here..."
                  : micSupported
                  ? "Type your reply or tap Speak Now..."
                  : "Microphone unavailable — type your reply here..."
              }
              className="flex-1 bg-transparent text-base text-white placeholder:text-slate-500 focus:outline-none sm:text-xs"
            />
            <button
              type="submit"
              aria-label="Send reply"
              className="cs-transition flex h-8 items-center gap-1.5 rounded-lg bg-[#DCF263] px-3 text-xs font-semibold text-[#0D1117] hover:bg-[#CFE650]"
            >
              <span>{interimText && !textInput ? "Done Speaking" : "Send"}</span>
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        ) : null}

        {/* Bottom Controls */}
        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3">
          {stage === "idle" ? (
            <button
              type="button"
              onClick={startCall}
              className="cs-transition inline-flex items-center gap-2 rounded-full bg-[#16C784] px-6 py-3 text-sm font-bold text-[#0D1117] shadow-[0_0_25px_rgba(22,199,132,0.4)] hover:bg-[#20E89C]"
            >
              <Mic className="h-4 w-4" />
              Start 2:30 Voice Call
            </button>
          ) : isCallActive ? (
            <>
              {speakingUi ? (
                <button
                  type="button"
                  onClick={handleInterruptAndListen}
                  className="cs-transition inline-flex items-center gap-1.5 rounded-full border border-[#DCF263]/40 bg-[#DCF263]/10 px-4 py-2 text-xs font-semibold text-[#DCF263] hover:bg-[#DCF263]/20"
                >
                  <Volume2 className="h-3.5 w-3.5 animate-pulse" />
                  Speaking... (Tap to Speak Now)
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#16C784]/35 bg-[#16C784]/10 px-4 py-2 text-xs font-semibold text-[#16C784]">
                  <Mic className="h-3.5 w-3.5 animate-pulse" />
                  {transcribing ? "Transcribing..." : listening ? "Listening..." : "Ready"}
                </span>
              )}
              {lastSpokenTextRef.current ? (
                <button
                  type="button"
                  onClick={() =>
                    speak(lastSpokenTextRef.current, () => startListeningLoop(), {
                      skipTranscript: true,
                    })
                  }
                  className="cs-transition inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#DCF263]" />
                  Replay
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => endCall("Call ended. Thank you for speaking with Cosmoshift!")}
                className="cs-transition inline-flex items-center gap-2 rounded-full bg-[#E24B4A] px-5 py-2 text-xs font-bold text-white hover:bg-[#E24B4A]/90"
              >
                <PhoneOff className="h-3.5 w-3.5" />
                End Call
              </button>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startCall}
                className="cs-transition rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                Start New Call
              </button>
              <button
                type="button"
                onClick={handleSaveSummaryAndProceed}
                className="cs-transition inline-flex items-center gap-2 rounded-full bg-[#16C784] px-6 py-2.5 text-xs font-bold text-[#0D1117] hover:bg-[#20E89C]"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                {stage === "summary" ? "Save & Proceed to Calendar →" : "Proceed to Calendar →"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
