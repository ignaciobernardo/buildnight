"use client";

import { useChat } from "@ai-sdk/react";
import Link from "next/link";
import React, { useRef, useState, useEffect, useCallback } from "react";

/* ── Constants ── */

const GLITCH_CHARS = "!@#$%&*<>?/\\[]+=~";

const FIXED_QUESTIONS = [
  "¿Cómo te llamás?",
  "¿Cuál es tu email?",
  "¿Cuál es tu usuario de GitHub?",
  "¿Cuál es tu perfil de LinkedIn?",
  "¿Qué es lo más copado que has hackeado/construido?",
];

const FIELD_KEYS = ["nombre", "email", "github", "linkedin", "mejor_hack"] as const;

const TRANSITION_MSG =
  "Perfecto, ya tengo tus datos. Ahora contame: ¿qué vas a construir en esta BuildNight?";

const SIDEBAR_PROJECTS: { label: string; href: string }[] = [
  { label: "platanus_hack_26", href: "https://hack.platan.us/tour/sponsor" },
  { label: "ssh asadi.to", href: "https://asadi.to/" },
  { label: "platanus_hack_25", href: "https://hack.platan.us/" },
  { label: "platanus_hack_24", href: "#" },
];

const SIDEBAR_CHATS = [
  "how to extort anthropic 101",
  "como prender la parrilla",
  "argentinismos siendo chileno.",
  "que hacer con 25$ creditos ",
  "receta empanadas tiendanube",
];

const RSVP_MARKER = "{RSVP_CONFIRMED}";
const STORAGE_CHATS_KEY = "buildnight_chats";
const STORAGE_STATUS_PREFIX = "buildnight_status_";
const STORAGE_CURRENT_USER_KEY = "buildnight_current_user";

export type RequestStatus = "waiting" | "confirmed" | "denied";

export type CachedChat = {
  id: string;
  title: string;
  email?: string;
  status: RequestStatus;
  createdAt: number;
};

/* ── Helpers ── */

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\-]/g, "")
    .replace(/-+/g, "-")
    .slice(0, 32) || "invitado";
}

function getStoredStatus(email: string): RequestStatus {
  if (typeof window === "undefined") return "waiting";
  const v = localStorage.getItem(STORAGE_STATUS_PREFIX + email);
  if (v === "confirmed" || v === "denied" || v === "waiting") return v;
  return "waiting";
}

function setStoredStatus(email: string, status: RequestStatus): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_STATUS_PREFIX + email, status);
}

function getStoredChats(): CachedChat[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_CHATS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as CachedChat[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function appendStoredChat(chat: CachedChat): void {
  if (typeof window === "undefined") return;
  const chats = getStoredChats();
  chats.unshift(chat);
  localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify(chats.slice(0, 50)));
}

export function getStoredCurrentUser(): { name: string; email: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_CURRENT_USER_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw) as { name?: string; email?: string };
    if (o && typeof o.name === "string" && typeof o.email === "string")
      return { name: o.name, email: o.email };
    return null;
  } catch {
    return null;
  }
}

function setStoredCurrentUser(name: string, email: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(
    STORAGE_CURRENT_USER_KEY,
    JSON.stringify({ name, email })
  );
}

function randomGlitchChar(): string {
  return GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
}

function randomGlitchText(source: string): string {
  return source
    .split("")
    .map((c) => (c === " " || c === "\n" ? c : randomGlitchChar()))
    .join("");
}

function formatTime(ms?: number): string {
  if (ms == null) return "";
  const d = new Date(ms);
  return d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/* ── Types ── */

type LocalMsg = {
  id: string;
  role: "assistant" | "user";
  text: string;
  time: number;
  reveal?: boolean; // true = decode with Matrix glitch effect
};

type DisplayMsg = {
  id: string;
  role: "assistant" | "user";
  text: string;
  time: string;
  streaming?: boolean;
  reveal?: boolean;
};

/* ── Streaming glitch decode component (Matrix-style) ── */

function GlitchStreamText({
  text,
  isStreaming,
  onTick,
}: {
  text: string;
  isStreaming: boolean;
  onTick?: () => void;
}) {
  const [cursor, setCursor] = useState(0);
  const [done, setDone] = useState(false);
  const [, setTick] = useState(0);
  const textRef = useRef(text);
  const isStreamingRef = useRef(isStreaming);
  const onTickRef = useRef(onTick);
  const wasFullOnMount = useRef(!isStreaming && text.length > 0);
  textRef.current = text;
  isStreamingRef.current = isStreaming;
  onTickRef.current = onTick;

  const FRONTIER = 3;

  useEffect(() => {
    if (done) return;
    let tickCount = 0;
    const id = setInterval(() => {
      setCursor((prev) => {
        const target = textRef.current.length;
        const gap = target - prev;
        // Adaptive speed: scales with how far behind we are
        // Min 1 char/tick for the typing feel, scales up to keep gap manageable
        const adaptive = Math.max(1, Math.ceil(gap / 15));
        // When streaming ended, catch up faster
        const speed =
          !isStreamingRef.current && !wasFullOnMount.current
            ? Math.max(adaptive, 8)
            : adaptive;
        const next = Math.min(prev + speed, target);
        // Done when we've caught up AND text is no longer growing
        if (next >= target && !isStreamingRef.current) {
          setDone(true);
        }
        return next;
      });
      setTick((t) => t + 1);
      // Call onTick every 3 ticks to trigger scroll
      tickCount++;
      if (tickCount % 3 === 0) onTickRef.current?.();
    }, 30);
    return () => clearInterval(id);
  }, [done]);

  // Already fully revealed
  if (done) return <span>{text}</span>;

  // Characters up to cursor are "typed out"
  const typed = text.slice(0, cursor);
  // The last FRONTIER chars of the typed region show as glitch
  const resolvedEnd = Math.max(0, cursor - FRONTIER);
  const resolved = text.slice(0, resolvedEnd);
  const frontier = text.slice(resolvedEnd, cursor);

  if (cursor === 0) return null;

  const glitched = frontier
    .split("")
    .map((c) => (c === " " || c === "\n" ? c : randomGlitchChar()))
    .join("");

  return (
    <>
      <span>{resolved}</span>
      <span className="text-[#E1FF00]">{glitched}</span>
    </>
  );
}

/* ── Hover glitch component ── */

function HoverGlitchText({ text }: { text: string }) {
  const [hovered, setHovered] = useState(false);
  const [glitch, setGlitch] = useState("");
  const srcRef = useRef(text);
  srcRef.current = text;

  useEffect(() => {
    if (!hovered) return;
    const run = () => setGlitch(randomGlitchText(srcRef.current));
    run();
    const id = setInterval(run, 80);
    return () => clearInterval(id);
  }, [hovered]);

  return (
    <span
      onMouseEnter={() => {
        setHovered(true);
        setGlitch(randomGlitchText(text));
      }}
      onMouseLeave={() => setHovered(false)}
      className={hovered ? "text-[#E1FF00] cursor-default" : ""}
    >
      {hovered ? glitch : text}
    </span>
  );
}

/* ── Glitch input: last 3 chars flicker as you type ── */

const GlitchInput = React.forwardRef<
  HTMLInputElement,
  {
    value: string;
    onChange: (v: string) => void;
    disabled: boolean;
    placeholder: string;
  }
>(function GlitchInput({ value, onChange, disabled, placeholder }, ref) {
  const TAIL = 3;
  const [, setTick] = useState(0);
  const prevLenRef = useRef(0);
  const glitchUntilRef = useRef(0); // timestamp until which we glitch

  // When new chars are typed, start glitch timer
  useEffect(() => {
    if (value.length > prevLenRef.current) {
      glitchUntilRef.current = Date.now() + 150;
    }
    prevLenRef.current = value.length;
  }, [value]);

  // Re-render periodically while glitch is active
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60);
    return () => clearInterval(id);
  }, []);

  const now = Date.now();
  const isGlitching = value.length > 0 && now < glitchUntilRef.current;

  const stableLen = Math.max(0, value.length - TAIL);
  const stablePart = value.slice(0, stableLen);
  const tailPart = value.slice(stableLen);
  const glitchedTail = isGlitching
    ? tailPart
        .split("")
        .map((c) => (c === " " ? " " : randomGlitchChar()))
        .join("")
    : tailPart;

  return (
    <div
      className="relative w-full"
      onClick={() => (ref as React.RefObject<HTMLInputElement>)?.current?.focus()}
    >
      {/* Hidden real input */}
      <input
        ref={ref}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={placeholder}
        autoFocus
        autoComplete="off"
        className="absolute inset-0 w-full bg-transparent text-transparent caret-[#E1FF00] text-[15px] outline-none border-none focus:ring-0 placeholder:text-transparent"
        style={{ caretColor: "#E1FF00" }}
      />
      {/* Visible overlay */}
      <div
        className="w-full text-[15px] leading-normal pointer-events-none select-none h-[1.5em]"
        aria-hidden
      >
        {value.length === 0 ? (
          <span className="text-[#525252]">{placeholder}</span>
        ) : (
          <>
            <span className="text-[#fafafa]">{stablePart}</span>
            <span className={isGlitching ? "text-[#E1FF00]" : "text-[#fafafa]"}>
              {glitchedTail}
            </span>
          </>
        )}
      </div>
    </div>
  );
});

/* ── Sidebar glitch-reveal text (decodes once on mount) ── */

function SidebarRevealText({
  text,
  delay = 0,
}: {
  text: string;
  delay?: number;
}) {
  const [phase, setPhase] = useState<"waiting" | "decoding" | "done">("waiting");
  const [decoded, setDecoded] = useState(0);
  const [, setTick] = useState(0);

  useEffect(() => {
    const timeout = setTimeout(() => setPhase("decoding"), delay);
    return () => clearTimeout(timeout);
  }, [delay]);

  useEffect(() => {
    if (phase !== "decoding") return;
    const id = setInterval(() => {
      setDecoded((prev) => {
        if (prev >= text.length) {
          setPhase("done");
          return prev;
        }
        return prev + 1;
      });
      setTick((t) => t + 1);
    }, 25);
    return () => clearInterval(id);
  }, [phase, text.length]);

  if (phase === "waiting") return <span className="opacity-0">{text}</span>;
  if (phase === "done") return <span>{text}</span>;

  const resolvedPart = text.slice(0, decoded);
  const remaining = text.slice(decoded);
  const glitched = remaining
    .split("")
    .map((c) => (c === " " ? " " : randomGlitchChar()))
    .join("");

  return (
    <>
      <span>{resolvedPart}</span>
      <span className="text-[#E1FF00]">{glitched}</span>
    </>
  );
}

/* ── Sidebar ── */

const STATUS_LABELS: Record<RequestStatus, string> = {
  waiting: "waiting...",
  confirmed: "confirmed...",
  denied: "denied...",
};

function Sidebar({
  userName,
  userEmail,
  requestStatus,
  cachedChats,
  visible,
  onNewChat,
  rsvpConfirmed,
}: {
  userName: string;
  userEmail?: string;
  requestStatus: RequestStatus;
  cachedChats: CachedChat[];
  visible: boolean;
  onNewChat: () => void;
  rsvpConfirmed: boolean;
}) {
  return (
    <div
      className={`
        flex flex-col h-full min-h-screen bg-[#000] border-r border-[#262626]
        flex-shrink-0 overflow-hidden
        ${visible ? "w-[240px] sidebar-enter" : "w-0 border-0"}
      `}
    >
      {visible && (
        <div className="flex flex-col h-full px-5 py-6 text-[13px]">
          {/* buildnight */}
          <div className="mb-6">
            <div className="text-[15px] text-[#fafafa]">
              <SidebarRevealText text="buildnight" delay={400} />
            </div>
            <div className="text-[10px] text-[#525252] mt-1 leading-tight">
              by: platanus<br />
              ft: llmnative<br />
              en: tiendanube
            </div>
          </div>

          {/* + new chat → genera código referido buildnight.com/refer/{slug} y reinicia chat */}
          <div
            className="text-[#a3a3a3] mb-8 cursor-pointer hover:text-[#fafafa]"
            onClick={onNewChat}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && onNewChat()}
          >
            <SidebarRevealText text="+ new chat" delay={550} />
          </div>

          {/* projects */}
          <div className="flex flex-col gap-2 mb-8">
            {SIDEBAR_PROJECTS.map((p, i) => (
              <a
                key={p.label}
                href={p.href}
                target={p.href.startsWith("http") ? "_blank" : undefined}
                rel={p.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="text-[#a3a3a3] cursor-pointer hover:text-[#fafafa] truncate block"
              >
                <SidebarRevealText text={p.label} delay={700 + i * 60} />
              </a>
            ))}
          </div>

          {/* recents: cached chats + easter eggs */}
          <div className="text-[11px] text-[#525252] mb-3">
            <SidebarRevealText text="Recents" delay={1000} />
          </div>
          <div className="flex flex-col gap-2 flex-1 min-h-0 overflow-auto">
            {cachedChats.map((c, i) => (
              <div
                key={c.id}
                className="text-[#525252] cursor-pointer hover:text-[#a3a3a3] truncate"
              >
                <SidebarRevealText text={c.title} delay={1150 + i * 80} />
              </div>
            ))}
            {SIDEBAR_CHATS.map((c, i) => (
              <div
                key={`easter-${i}`}
                className="text-[#525252] cursor-pointer hover:text-[#a3a3a3] truncate"
              >
                <SidebarRevealText
                  text={c}
                  delay={1150 + (cachedChats.length + i) * 80}
                />
              </div>
            ))}
          </div>

          {/* STATUS arriba de la línea (solo al terminar la postulación) */}
          <div className="mt-auto pt-4">
            {rsvpConfirmed && (
              <div className="text-[11px] text-[#525252] mb-3">
                <span className="text-[#737373]">STATUS: </span>
                <span
                  className={
                    requestStatus === "confirmed"
                      ? "text-[#22c55e]"
                      : requestStatus === "denied"
                        ? "text-[#ef4444]"
                        : "text-[#a3a3a3]"
                  }
                >
                  {STATUS_LABELS[requestStatus]}
                </span>
              </div>
            )}
            <div className="border-t border-[#262626] pt-4 flex items-center gap-2">
              <span className="text-[13px] text-[#fafafa] uppercase w-6 h-6 flex items-center justify-center flex-shrink-0">
                {userName.charAt(0)}
              </span>
              <div className="min-w-0">
                <div className="text-[13px] text-[#a3a3a3] truncate">
                  <SidebarRevealText text={userName} delay={1600} />
                </div>
                {userEmail && (
                  <div className="text-[11px] text-[#525252] truncate">
                    <SidebarRevealText text={userEmail} delay={1650} />
                  </div>
                )}
                <div className="text-[11px] text-[#525252]">
                  <SidebarRevealText text="plan tanus" delay={1750} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main Chat ── */

function extractIdeaTitle(text: string): string {
  const jsonMatch = text.match(/```json\s*([\s\S]*?)```/);
  if (jsonMatch) {
    try {
      const obj = JSON.parse(jsonMatch[1]) as { idea_final?: string };
      if (obj.idea_final && typeof obj.idea_final === "string") {
        const t = obj.idea_final.trim().slice(0, 40);
        return t ? `idea ${t}${obj.idea_final.length > 40 ? "…" : ""}` : "idea buildnight 36 horas";
      }
    } catch {
      // ignore
    }
  }
  return "idea buildnight 36 horas";
}

export default function Chat() {
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<"registration" | "ai">("registration");
  const [regStep, setRegStep] = useState(0);
  const [regData, setRegData] = useState<Record<string, string>>({});
  const regDataRef = useRef<Record<string, string>>({});
  const [localMessages, setLocalMessages] = useState<LocalMsg[]>([
    { id: "q-0", role: "assistant", text: FIXED_QUESTIONS[0], time: Date.now(), reveal: true },
  ]);
  const [userName, setUserName] = useState<string | null>(null);
  const [rsvpConfirmed, setRsvpConfirmed] = useState(false);
  const [cachedChats, setCachedChats] = useState<CachedChat[]>([]);
  const rsvpSavedRef = useRef(false);

  const { messages: aiMessages, sendMessage, status } = useChat();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const userEmail = regData.email ?? "";
  const requestStatus: RequestStatus =
    typeof window !== "undefined" ? getStoredStatus(userEmail) : "waiting";

  // Persist current user for leaderboard / other pages
  useEffect(() => {
    if (userName && regData.email) setStoredCurrentUser(userName, regData.email);
  }, [userName, regData.email]);

  // Load cached chats from localStorage (e.g. after mount or new chat)
  useEffect(() => {
    setCachedChats(getStoredChats());
  }, [phase, rsvpConfirmed]);

  // Detect RSVP_CONFIRMED in last assistant message and save chat once
  useEffect(() => {
    if (phase !== "ai" || rsvpSavedRef.current) return;
    const lastAssistant = [...aiMessages].reverse().find((m) => m.role === "assistant");
    if (!lastAssistant) return;
    const fullText =
      lastAssistant.parts
        ?.filter((p): p is { type: "text"; text: string } => p.type === "text")
        .map((p) => p.text)
        .join("") ?? "";
    if (fullText.includes(RSVP_MARKER)) {
      setRsvpConfirmed(true);
      rsvpSavedRef.current = true;
      const title = extractIdeaTitle(fullText);
      appendStoredChat({
        id: `chat-${Date.now()}`,
        title,
        email: userEmail || undefined,
        status: "waiting",
        createdAt: Date.now(),
      });
      setCachedChats(getStoredChats());
    }
  }, [phase, aiMessages, userEmail]);

  // Auto-focus input on mount and after each submit / phase change
  useEffect(() => {
    inputRef.current?.focus();
  }, [localMessages, phase, status]);

  const isWaiting = status === "submitted" || status === "streaming";

  // Scroll helper – called by GlitchStreamText on every few ticks
  const scrollToBottom = useCallback(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, []);

  // Auto-scroll on new messages / status changes
  useEffect(() => {
    scrollToBottom();
  }, [localMessages, aiMessages, status, scrollToBottom]);

  // Handle submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = input.trim();
    if (!t) return;

    if (phase === "registration") {
      const key = FIELD_KEYS[regStep];
      const newData = { ...regData, [key]: t };
      setRegData(newData);
      regDataRef.current = newData;

      // Capture the name on first step
      if (regStep === 0) {
        setUserName(t);
      }

      const userMsg: LocalMsg = {
        id: `u-${regStep}`,
        role: "user",
        text: t,
        time: Date.now(),
      };

      const next = regStep + 1;

      if (next < FIXED_QUESTIONS.length) {
        const botMsg: LocalMsg = {
          id: `q-${next}`,
          role: "assistant",
          text: FIXED_QUESTIONS[next],
          time: Date.now(),
          reveal: true,
        };
        setLocalMessages((prev) => [...prev, userMsg, botMsg]);
        setRegStep(next);
      } else {
        // Registration done → transition to AI
        const transMsg: LocalMsg = {
          id: "transition",
          role: "assistant",
          text: TRANSITION_MSG,
          time: Date.now(),
          reveal: true,
        };
        setLocalMessages((prev) => [...prev, userMsg, transMsg]);
        setPhase("ai");
      }
    } else {
      // AI phase
      if (status !== "ready") return;
      sendMessage(
        { text: t },
        { body: { registrationData: regDataRef.current } }
      );
    }

    setInput("");
  };

  // Build unified display list
  const allMessages: DisplayMsg[] = [];

  // 1. Local registration messages
  for (const m of localMessages) {
    allMessages.push({
      id: m.id,
      role: m.role,
      text: m.text,
      time: formatTime(m.time),
      reveal: m.reveal,
    });
  }

  // 2. AI messages (strip RSVP_MARKER from display)
  if (phase === "ai") {
    for (const m of aiMessages) {
      const isLastAssistant =
        m.role === "assistant" &&
        m.id === aiMessages[aiMessages.length - 1]?.id &&
        isWaiting;

      let text =
        m.parts
          ?.filter(
            (p): p is { type: "text"; text: string } => p.type === "text"
          )
          .map((p) => p.text)
          .join("") ?? "";
      if (text.includes(RSVP_MARKER)) {
        text = text.replace(RSVP_MARKER, "").trimEnd();
      }

      allMessages.push({
        id: m.id,
        role: m.role as "assistant" | "user",
        text,
        time: formatTime(
          m.role === "assistant"
            ? (m.metadata as { createdAt?: number } | undefined)?.createdAt
            : Date.now()
        ),
        streaming: isLastAssistant,
      });
    }

    // Pending assistant placeholder
    const last = allMessages[allMessages.length - 1];
    if (isWaiting && (!last || last.role === "user")) {
      allMessages.push({
        id: "pending",
        role: "assistant",
        text: "",
        time: formatTime(Date.now()),
        streaming: true,
      });
    }
  }

  const inputDisabled =
    phase === "registration"
      ? false
      : phase === "ai"
        ? status !== "ready" || rsvpConfirmed
        : false;

  const showSidebar = userName !== null;

  const [referralToast, setReferralToast] = useState<string | null>(null);

  // Solo copia el referido y muestra el aviso; no cierra ni reinicia el chat
  const handleCopyReferral = useCallback(() => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/refer/${slugify(userName ?? "invitado")}`
        : "";
    if (url) {
      navigator.clipboard.writeText(url).then(() => setReferralToast(url));
    }
  }, [userName]);

  return (
    <div className="flex h-full min-h-screen bg-[#000]">
      {/* Sidebar */}
      <Sidebar
        userName={userName ?? ""}
        userEmail={userEmail || undefined}
        requestStatus={requestStatus}
        cachedChats={cachedChats}
        visible={showSidebar}
        onNewChat={handleCopyReferral}
        rsvpConfirmed={rsvpConfirmed}
      />

      {/* Chat area */}
      <div className="flex flex-col flex-1 min-w-0">
        {referralToast && (
          <div className="px-6 py-3 bg-[#171717] border-b border-[#262626] text-[13px] text-[#a3a3a3] flex items-start justify-between gap-4">
            <div>
              <div className="text-[#fafafa] mb-1">
                Referido copiado:{" "}
                <a
                  href={referralToast}
                  className="text-[#E1FF00] hover:underline break-all"
                >
                  {referralToast}
                </a>
              </div>
              <div className="text-[12px] text-[#737373]">
                Mientras más personas refieras, más chance de participar en el sorteo de $100 créditos Claude Code.{" "}
                <Link href="/refer/leaderboard" className="text-[#E1FF00] hover:underline">
                  leaderboard
                </Link>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReferralToast(null)}
              className="text-[#525252] hover:text-[#a3a3a3] flex-shrink-0 p-1"
              aria-label="Cerrar"
            >
              ×
            </button>
          </div>
        )}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-6 py-8 max-w-2xl mx-auto w-full"
        >
          <div className="flex flex-col gap-8">
            {allMessages.map((msg) => (
              <div key={msg.id} className="flex gap-4">
                <div
                  className="flex-shrink-0 w-px min-h-full self-stretch bg-[#404040] rounded-full"
                  aria-hidden
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] text-[#a3a3a3] mb-1">
                    {msg.time} | {msg.role === "user" ? "You" : "Platanus"}
                  </div>
                  <div className="text-[15px] text-[#fafafa] leading-relaxed whitespace-pre-wrap break-words flex items-start gap-2 flex-wrap">
                    {msg.streaming && (
                      <video
                        src="/banana-loading.webm"
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-8 h-8 object-cover rounded flex-shrink-0"
                        aria-hidden
                      />
                    )}
                    {msg.streaming ? (
                      <GlitchStreamText text={msg.text} isStreaming onTick={scrollToBottom} />
                    ) : msg.reveal ? (
                      <GlitchStreamText text={msg.text} isStreaming={false} onTick={scrollToBottom} />
                    ) : (
                      <HoverGlitchText text={msg.text} />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form
          className="border-t border-[#262626] bg-[#000] px-6 py-4 max-w-2xl w-full mx-auto"
          onSubmit={handleSubmit}
        >
          <GlitchInput
            ref={inputRef}
            value={input}
            onChange={setInput}
            disabled={inputDisabled}
            placeholder="Type a message..."
          />
        </form>
      </div>
    </div>
  );
}
