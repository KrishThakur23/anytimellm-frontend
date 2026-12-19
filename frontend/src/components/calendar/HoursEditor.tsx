"use client";

import { Plus, X } from "lucide-react";
import type { Hours } from "@/lib/api";
import { WEEKDAYS } from "@/lib/time";
import { field, iconButton } from "@/components/ui/forms";

const USUAL: [string, string] = ["10:00", "20:00"];

export default function HoursEditor({ hours, onChange }: { hours: Hours; onChange: (hours: Hours) => void }) {
  const setDay = (day: string, spans: Hours[string]) => onChange({ ...hours, [day]: spans });

  return (
    <div className="divide-y divide-slate-100">
      {WEEKDAYS.map(([day, name]) => {
        const spans = hours[day] ?? [];
        return (
          <div key={day} className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 py-3">
            <label className="flex items-center gap-2.5 w-36 sm:pt-2 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={spans.length > 0}
                onChange={(e) => setDay(day, e.target.checked ? [USUAL] : [])}
                className="w-4 h-4 accent-purple-600 cursor-pointer"
              />
              {name}
            </label>
            {spans.length === 0 ? (
              <span className="text-sm text-slate-500 sm:pt-2">Closed</span>
            ) : (
              <div className="space-y-2">
                {spans.map((span, index) => {
                  const setEnd = (end: 0 | 1, value: string) =>
                    value && setDay(day, spans.map((s, i) => (i !== index ? s : end === 0 ? [value, s[1]] : [s[0], value])));
                  return (
                    <div key={index} className="flex items-center gap-2">
                      <input type="time" aria-label={`${name} opens`} value={span[0]} onChange={(e) => setEnd(0, e.target.value)} className={field} />
                      <span className="text-sm text-slate-500">to</span>
                      <input type="time" aria-label={`${name} closes`} value={span[1]} onChange={(e) => setEnd(1, e.target.value)} className={field} />
                      {spans.length > 1 && (
                        <button type="button" aria-label={`Remove this time on ${name}`} onClick={() => setDay(day, spans.filter((_, i) => i !== index))} className={iconButton}>
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
                {spans.length < 6 && (
                  <button
                    type="button"
                    onClick={() => setDay(day, [...spans, ["", ""]])}
                    className="inline-flex items-center gap-1 text-xs font-medium text-purple-700 hover:text-purple-900 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add a second time, for example after a lunch break
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
