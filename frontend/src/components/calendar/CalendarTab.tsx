"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import type { CalendarSettings } from "@/lib/api";
import Notice from "@/components/ui/Notice";
import ClassSchedule from "./ClassSchedule";
import DayView from "./DayView";
import HoursAndPeople from "./HoursAndPeople";

const VIEWS = { day: "Day", hours: "Hours & people", classes: "Class schedule" } as const;
type View = keyof typeof VIEWS;

export default function CalendarTab({ businessId }: { businessId: string }) {
  const [chosen, setChosen] = useState<View | null>(null);
  const [settings, setSettings] = useState<CalendarSettings | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getCalendarSettings().then(setSettings, (err: Error) => setError(err.message));
  }, []);

  if (!settings) {
    return error ? <Notice error={error} /> : <Loader2 aria-label="Loading" className="w-5 h-5 animate-spin text-slate-400" />;
  }

  const isEmpty = settings.bookables.length === 0 && !settings.feed.linked;
  const view = chosen ?? (isEmpty ? "hours" : "day");
  // The AI only offers times once there are both hours and someone to book.
  const hasHours = Object.keys(settings.hours).length > 0 || settings.bookables.some((b) => b.hours);
  const missing = settings.bookables.length > 0 && !hasHours
    ? "Save your opening hours to let customers book."
    : settings.bookables.length === 0 && hasHours && !settings.feed.linked
      ? "Add at least one person, table or room to let customers book."
      : null;

  return (
    <div className="space-y-6 text-left pb-12">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">Calendar</h1>
        <p className="text-sm text-slate-500 mt-1 max-w-2xl">
          The AI looks here before it offers a time, and books straight into it. Two customers can&apos;t get the same slot.
        </p>
      </div>
      <div role="tablist" className="flex gap-1 border-b border-slate-200 overflow-x-auto">
        {(Object.keys(VIEWS) as View[]).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => setChosen(id)}
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px cursor-pointer ${
              view === id ? "border-purple-600 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {VIEWS[id]}
          </button>
        ))}
      </div>
      {missing && <p className="px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-900">{missing}</p>}
      {view === "day" && <DayView businessId={businessId} />}
      {view === "hours" && <HoursAndPeople settings={settings} onChange={setSettings} />}
      {view === "classes" && <ClassSchedule settings={settings} onChange={setSettings} />}
    </div>
  );
}
