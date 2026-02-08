"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const STORAGE_CHATS_KEY = "buildnight_chats";
const STORAGE_STATUS_PREFIX = "buildnight_status_";
const STORAGE_CURRENT_USER_KEY = "buildnight_current_user";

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
];

type RequestStatus = "waiting" | "confirmed" | "denied";

type CachedChat = {
  id: string;
  title: string;
  email?: string;
  status: RequestStatus;
  createdAt: number;
};

const STATUS_LABELS: Record<RequestStatus, string> = {
  waiting: "waiting...",
  confirmed: "confirmed...",
  denied: "denied...",
};

function getStoredCurrentUser(): { name: string; email: string } | null {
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

function getStoredStatus(email: string): RequestStatus {
  if (typeof window === "undefined") return "waiting";
  const v = localStorage.getItem(STORAGE_STATUS_PREFIX + email);
  if (v === "confirmed" || v === "denied" || v === "waiting") return v;
  return "waiting";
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

// Placeholder leaderboard data (sin backend por ahora)
const PLACEHOLDER_LEADERBOARD = [
  { rank: 1, name: "—", referidos: "—" },
  { rank: 2, name: "—", referidos: "—" },
  { rank: 3, name: "—", referidos: "—" },
  { rank: 4, name: "—", referidos: "—" },
  { rank: 5, name: "—", referidos: "—" },
];

export default function LeaderboardPage() {
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [chats, setChats] = useState<CachedChat[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setUser(getStoredCurrentUser());
    setChats(getStoredChats());
    setMounted(true);
  }, []);

  const requestStatus = user ? getStoredStatus(user.email) : "waiting";
  const showSidebar = mounted && user !== null;

  return (
    <div className="flex h-full min-h-screen bg-[#000]">
      {/* Sidebar - misma estructura que la app principal */}
      <div
        className={`
          flex flex-col h-full min-h-screen bg-[#000] border-r border-[#262626]
          flex-shrink-0 overflow-hidden
          ${showSidebar ? "w-[240px]" : "w-0 border-0"}
        `}
      >
        {showSidebar && user && (
          <div className="flex flex-col h-full px-5 py-6 text-[13px]">
            <div className="mb-6">
              <Link href="/" className="text-[15px] text-[#fafafa] block">
                buildnight
              </Link>
              <div className="text-[10px] text-[#525252] mt-1 leading-tight">
                by: platanus<br />
                ft: llmnative<br />
                en: tiendanube
              </div>
            </div>

            <Link
              href="/"
              className="text-[#a3a3a3] mb-8 block hover:text-[#fafafa]"
            >
              + new chat
            </Link>

            <div className="flex flex-col gap-2 mb-8">
              {SIDEBAR_PROJECTS.map((p) => (
                <a
                  key={p.label}
                  href={p.href}
                  target={p.href.startsWith("http") ? "_blank" : undefined}
                  rel={p.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="text-[#a3a3a3] hover:text-[#fafafa] truncate block"
                >
                  {p.label}
                </a>
              ))}
            </div>

            <div className="text-[11px] text-[#525252] mb-3">Recents</div>
            <div className="flex flex-col gap-2 flex-1 min-h-0 overflow-auto">
              {chats.map((c) => (
                <div
                  key={c.id}
                  className="text-[#525252] hover:text-[#a3a3a3] truncate"
                >
                  {c.title}
                </div>
              ))}
              {SIDEBAR_CHATS.map((c, i) => (
                <div
                  key={i}
                  className="text-[#525252] hover:text-[#a3a3a3] truncate"
                >
                  {c}
                </div>
              ))}
            </div>

            <div className="mt-auto pt-4">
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
              <div className="border-t border-[#262626] pt-4 flex items-center gap-2">
                <span className="text-[13px] text-[#fafafa] uppercase w-6 h-6 flex items-center justify-center flex-shrink-0 bg-[#262626] rounded">
                  {user.name.charAt(0)}
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] text-[#a3a3a3] truncate">
                    {user.name}
                  </div>
                  <div className="text-[11px] text-[#525252] truncate">
                    {user.email}
                  </div>
                  <div className="text-[11px] text-[#525252]">plan tanus</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main: leaderboard */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex-1 overflow-y-auto px-6 py-8 max-w-2xl mx-auto w-full">
          <h1 className="text-[22px] text-[#fafafa] mb-2">Leaderboard</h1>
          <p className="text-[13px] text-[#737373] mb-8">
            Quienes más refieran suman chances para el sorteo de $100 créditos Claude Code.
          </p>

          <div className="border border-[#262626] rounded overflow-hidden">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-[#262626] bg-[#0a0a0a]">
                  <th className="text-left py-3 px-4 text-[#737373] font-medium">
                    #
                  </th>
                  <th className="text-left py-3 px-4 text-[#737373] font-medium">
                    Nombre
                  </th>
                  <th className="text-left py-3 px-4 text-[#737373] font-medium">
                    Referidos
                  </th>
                </tr>
              </thead>
              <tbody>
                {PLACEHOLDER_LEADERBOARD.map((row) => (
                  <tr
                    key={row.rank}
                    className="border-b border-[#262626] last:border-0"
                  >
                    <td className="py-3 px-4 text-[#a3a3a3]">{row.rank}</td>
                    <td className="py-3 px-4 text-[#fafafa]">{row.name}</td>
                    <td className="py-3 px-4 text-[#E1FF00]">{row.referidos}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!showSidebar && (
            <p className="text-[12px] text-[#525252] mt-8">
              <Link href="/" className="text-[#E1FF00] hover:underline">
                Volver al chat
              </Link>{" "}
              para registrarte y que tu info aparezca en el sidebar.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
