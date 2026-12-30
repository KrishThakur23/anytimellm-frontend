"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlarmClock, TriangleAlert, X } from "lucide-react";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function remaining(ms: number) {
  if (ms <= 0) return "Trial ended";
  if (ms < MINUTE) return "Less than a minute left";
  if (ms <= HOUR) {
    const minutes = Math.ceil(ms / MINUTE);
    return minutes === 1 ? "1 minute left" : minutes + " minutes left";
  }
  if (ms <= DAY) {
    const minutes = Math.ceil(ms / MINUTE);
    return Math.floor(minutes / 60) + "h " + (minutes % 60) + "m left";
  }
  const hours = Math.ceil(ms / HOUR);
  const days = Math.floor(hours / 24);
  const extra = hours % 24;
  return days + (days === 1 ? " day" : " days") + (extra ? " " + extra + "h" : "") + " left";
}

export default function TrialCountdown({ workspace, end }: { workspace: string; end: string }) {
  const deadline = Date.parse(end);
  const [clock, setClock] = useState(() => Date.now());
  const ms = deadline - clock;
  const urgent = ms <= DAY;
  const soon = ms <= 3 * DAY;
  const snooze = ms <= HOUR ? 15 * MINUTE : urgent ? HOUR : 6 * HOUR;
  const key = `trial-reminder:${workspace}:${deadline}:${snooze}`;
  const [hiddenUntil, setHiddenUntil] = useState(() => {
    try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; }
  });

  useEffect(() => {
    function sync() {
      setClock(Date.now());
      try {
        setHiddenUntil(Number(localStorage.getItem(key)) || 0);
      } catch {
        // Keep the in-memory dismissal if storage is unavailable.
      }
    }
    const initial = window.setTimeout(sync, 0);
    const interval = window.setInterval(sync, 15_000);
    window.addEventListener("focus", sync);
    window.addEventListener("storage", sync);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
      window.removeEventListener("focus", sync);
      window.removeEventListener("storage", sync);
    };
  }, [key]);

  if (!Number.isFinite(deadline)) return null;
  const date = new Date(deadline).toLocaleString(undefined, {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short",
  });
  const Icon = soon ? TriangleAlert : AlarmClock;
  const tone = urgent ? "bg-red-700 text-white" : soon ? "bg-amber-300 text-amber-950" : "bg-amber-100 text-amber-950";
  const delay = snooze === HOUR ? "1 hour" : snooze === 6 * HOUR ? "6 hours" : "15 minutes";

  return (
    <aside aria-label="Free trial" className={`shrink-0 ${tone}`}>
      <div className="flex items-center gap-2 px-3 py-2 md:px-6">
        <Icon size={18} aria-hidden className="shrink-0" />
        <div className="min-w-0 flex-1 text-xs sm:text-sm">
          <strong className="tabular-nums">{ms > 0 && "Free trial · "}{remaining(ms)}</strong>
          <time dateTime={end} className="block text-xs xl:ml-3 xl:inline">
            {ms > 0 ? "Ends " : "Ended "}{date}
          </time>
        </div>
        <Link href="/pricing" className="shrink-0 rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800">
          Choose plan
        </Link>
      </div>
      {soon && ms > 0 && clock >= hiddenUntil && (
        <div role="alert" className="flex items-center gap-3 border-t border-black/10 px-3 py-2 text-xs md:px-6 sm:text-sm">
          <p className="flex-1"><strong>{urgent ? "Final 24 hours." : "Trial ending soon."}</strong> Your workspace will lock when the trial ends. Your data stays saved.</p>
          <button type="button" aria-label={`Remind me in ${delay}`} title={`Remind me in ${delay}`}
            className="rounded-md p-2 hover:bg-black/10" onClick={() => {
              const until = Date.now() + snooze;
              setHiddenUntil(until);
              try { localStorage.setItem(key, String(until)); } catch { /* Session only. */ }
            }}>
            <X size={16} />
          </button>
        </div>
      )}
    </aside>
  );
}
