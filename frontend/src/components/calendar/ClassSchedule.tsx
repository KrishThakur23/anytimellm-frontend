"use client";

import { useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import type { CalendarSettings } from "@/lib/api";
import { timestamp } from "@/lib/time";
import { card, field, label, primaryButton, quietButton } from "@/components/ui/forms";
import Notice from "@/components/ui/Notice";

interface Props {
  settings: CalendarSettings;
  onChange: (settings: CalendarSettings) => void;
}

/** Copies classes from the calendar the business already keeps. */
export default function ClassSchedule({ settings, onChange }: Props) {
  const { feed } = settings;
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ error?: string; done?: string }>({});

  const run = async (change: () => Promise<CalendarSettings>, done?: string) => {
    setBusy(true);
    setResult({});
    try {
      onChange(await change());
      setResult({ done });
      setLink("");
    } catch (err) {
      setResult({ error: err instanceof Error ? err.message : "Something went wrong. Try again." });
    } finally {
      setBusy(false);
    }
  };

  const unlink = () => {
    if (confirm("Unlink this calendar? The AI stops answering questions about your classes.")) run(api.unlinkClassCalendar);
  };

  if (!feed.linked) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); run(() => api.linkClassCalendar(link)); }} className={card}>
        <h2 className="font-semibold text-slate-900">Link the calendar you already use</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-2xl">
          The AI tells customers which classes are on, and can book places for them. Changes you make in your own
          calendar are picked up within 15 minutes.
        </p>
        <div className="mt-4">
          <label htmlFor="feed-link" className={label}>iCal link</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input id="feed-link" required value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://calendar.google.com/calendar/ical/.../basic.ics" autoComplete="off" className={`${field} flex-1`} />
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} Link calendar
            </button>
          </div>
        </div>
        <div className="mt-3"><Notice {...result} /></div>
        <ul className="mt-5 text-sm text-slate-600 space-y-2 list-disc pl-5 max-w-2xl">
          <li><strong className="text-slate-800">Google Calendar:</strong> on a computer, open the calendar&apos;s settings and copy &quot;Secret address in iCal format&quot;.</li>
          <li><strong className="text-slate-800">Outlook:</strong> in Settings, open Shared calendars, publish the calendar and copy the ICS link.</li>
          <li><strong className="text-slate-800">Apple Calendar:</strong> share the calendar as a public calendar and copy its link.</li>
          <li>
            Use a calendar that only has your classes. Customers can ask about everything on it, except events marked
            private.
          </li>
        </ul>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <section className={card}>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-900">{feed.name ?? "Your calendar"} is linked</h2>
            <p className="text-sm text-slate-500 mt-1">
              {feed.synced_at && `Last updated ${timestamp(feed.synced_at)}. `}
              {feed.classes.length ? `${feed.classes.length} kinds of classes in the next 60 days.` : "It has no classes in the next 60 days."}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button type="button" disabled={busy} onClick={() => run(api.syncClassCalendar)} className={quietButton}>
              <RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} /> Update now
            </button>
            <button type="button" disabled={busy} onClick={unlink} className={quietButton}>Unlink</button>
          </div>
        </div>
        <div className="mt-3">
          <Notice error={result.error ?? (feed.error && `The last update didn't work, so customers get the older schedule. ${feed.error}`)} />
        </div>
      </section>
      <Places key={feed.classes.join("\n")} settings={settings} busy={busy} result={result} onSave={(places) => run(() => api.saveClassPlaces(places), "Saved.")} />
    </div>
  );
}

interface PlacesProps {
  settings: CalendarSettings;
  busy: boolean;
  result: { error?: string; done?: string };
  onSave: (places: Pick<CalendarSettings["feed"], "default_places" | "class_places">) => void;
}

function Places({ settings, busy, result, onSave }: PlacesProps) {
  const { feed } = settings;
  const [usual, setUsual] = useState(feed.default_places?.toString() ?? "");
  const [own, setOwn] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(feed.class_places).map(([title, places]) => [title, String(places)]))
  );

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      default_places: usual === "" ? null : Number(usual),
      class_places: Object.fromEntries(Object.entries(own).filter(([, v]) => v !== "").map(([title, v]) => [title, Number(v)])),
    });
  };

  return (
    <form onSubmit={save} className={card}>
      <h2 className="font-semibold text-slate-900">Places in a class</h2>
      <p className="text-sm text-slate-500 mt-1 max-w-2xl">
        With a number, the AI books customers in until the class is full. Without one, it only tells them when the class is.
      </p>
      <ul className="mt-3 divide-y divide-slate-100">
        <li className="py-2.5 flex items-center justify-between gap-4">
          <label htmlFor="places-usual" className="text-sm font-medium text-slate-900">Every class, unless set below</label>
          <input id="places-usual" type="number" min={0} max={10000} value={usual} onChange={(e) => setUsual(e.target.value)} placeholder="Not bookable" className={`${field} w-32`} />
        </li>
        {feed.classes.map((title, index) => (
          <li key={title} className="py-2.5 flex items-center justify-between gap-4">
            <label htmlFor={`places-${index}`} className="text-sm text-slate-800">{title}</label>
            <input id={`places-${index}`} type="number" min={0} max={10000} value={own[title] ?? ""} onChange={(e) => setOwn({ ...own, [title]: e.target.value })} placeholder={usual || "Not bookable"} className={`${field} w-32`} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-4">
        <button type="submit" disabled={busy} className={primaryButton}>Save places</button>
        <Notice done={result.done} />
      </div>
    </form>
  );
}
