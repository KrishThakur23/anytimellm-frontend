"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";
import type { Bookable, CalendarSettings } from "@/lib/api";
import { longDate } from "@/lib/time";
import { card, field, iconButton, label, primaryButton, quietButton } from "@/components/ui/forms";
import Notice from "@/components/ui/Notice";
import HoursEditor from "./HoursEditor";

const WEEK: CalendarSettings["hours"] = Object.fromEntries(
  ["mon", "tue", "wed", "thu", "fri", "sat"].map((day) => [day, [["10:00", "20:00"]]])
);

const message = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Try again.");

interface Props {
  settings: CalendarSettings;
  onChange: (settings: CalendarSettings) => void;
}

export default function HoursAndPeople({ settings, onChange }: Props) {
  return (
    <div className="space-y-6">
      <People settings={settings} onChange={onChange} />
      <Opening settings={settings} onChange={onChange} />
      <Services settings={settings} onChange={onChange} />
    </div>
  );
}

function People({ settings, onChange }: Props) {
  const [name, setName] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { bookables } = settings;

  const run = async (change: () => Promise<Bookable[]>) => {
    setBusy(true);
    setError(null);
    try {
      onChange({ ...settings, bookables: await change() });
      return true;
    } catch (err) {
      setError(message(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const added = await run(async () => [...bookables, await api.addBookable({ name, details: details || null, hours: null })]);
    if (added) {
      setName("");
      setDetails("");
    }
  };

  const remove = (bookable: Bookable) => {
    if (!confirm(`Remove ${bookable.name}? Bookings already made stay in the calendar.`)) return;
    run(async () => {
      await api.removeBookable(bookable.id);
      return bookables.filter((b) => b.id !== bookable.id);
    });
  };

  return (
    <section className={card}>
      <h2 className="font-semibold text-slate-900">People, tables and rooms</h2>
      <p className="text-sm text-slate-500 mt-1 max-w-2xl">
        Add whatever can only serve one customer at a time. The AI starts booking as soon as there is at least one.
      </p>

      <ul className="mt-4 divide-y divide-slate-100">
        {bookables.map((bookable) => (
          <PersonRow
            key={bookable.id}
            bookable={bookable}
            usual={settings.hours}
            onSave={(changed) =>
              run(async () => {
                const saved = await api.saveBookable(changed);
                return bookables.map((b) => (b.id === saved.id ? saved : b));
              })
            }
            onRemove={() => remove(bookable)}
          />
        ))}
      </ul>

      <form onSubmit={add} className="mt-4 flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="sm:w-48">
          <label htmlFor="bookable-name" className={label}>Name</label>
          <input id="bookable-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="Asha" className={`${field} w-full`} />
        </div>
        <div className="flex-1">
          <label htmlFor="bookable-details" className={label}>What customers should know (optional)</label>
          <input id="bookable-details" maxLength={255} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Senior stylist, or: window table, seats 2" className={`${field} w-full`} />
        </div>
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Add
        </button>
      </form>
      <div className="mt-3"><Notice error={error} /></div>
    </section>
  );
}

interface PersonRowProps {
  bookable: Bookable;
  usual: CalendarSettings["hours"];
  onSave: (bookable: Bookable) => Promise<boolean>;
  onRemove: () => void;
}

function PersonRow({ bookable, usual, onSave, onRemove }: PersonRowProps) {
  const [draft, setDraft] = useState<Bookable | null>(null);

  return (
    <li className="py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">{bookable.name}</p>
          <p className="text-sm text-slate-500">
            {[bookable.details, bookable.hours ? "Own hours" : "Usual opening hours"].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button type="button" onClick={() => setDraft(draft ? null : bookable)} className={quietButton}>
            {draft ? "Close" : "Edit"}
          </button>
          <button type="button" onClick={onRemove} aria-label={`Remove ${bookable.name}`} className={iconButton}>
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      {draft && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await onSave(draft)) setDraft(null);
          }}
          className="mt-3 p-4 bg-slate-50 rounded-lg space-y-4"
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <input required maxLength={100} aria-label="Name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={`${field} sm:w-48`} />
            <input maxLength={255} aria-label="What customers should know" value={draft.details ?? ""} onChange={(e) => setDraft({ ...draft, details: e.target.value || null })} className={`${field} flex-1`} />
          </div>
          <label className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.hours !== null}
              onChange={(e) => setDraft({ ...draft, hours: e.target.checked ? usual : null })}
              className="w-4 h-4 accent-purple-600 cursor-pointer"
            />
            Different hours from the rest of the business
          </label>
          {draft.hours && <HoursEditor hours={draft.hours} onChange={(hours) => setDraft({ ...draft, hours })} />}
          <button type="submit" className={primaryButton}>Save</button>
        </form>
      )}
    </li>
  );
}

function Opening({ settings, onChange }: Props) {
  // A calendar that was never set up starts with common hours, which count once they are saved.
  const isNew = Object.keys(settings.hours).length === 0;
  const [draft, setDraft] = useState({
    timezone: settings.timezone,
    hours: isNew ? WEEK : settings.hours,
    closed_dates: settings.closed_dates,
    appointment_minutes: String(settings.appointment_minutes),
  });
  const [closedDate, setClosedDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ error?: string; done?: string }>({});

  const change = (changes: Partial<typeof draft>) => {
    setDraft({ ...draft, ...changes });
    setResult({});
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      onChange(await api.saveCalendarSettings({ ...draft, appointment_minutes: Number(draft.appointment_minutes) }));
      setResult({ done: "Saved. The AI uses these hours from now on." });
    } catch (err) {
      setResult({ error: message(err) });
    } finally {
      setBusy(false);
    }
  };

  // Some browsers only list India's zone under its old name.
  const zones = [...new Set([draft.timezone, "Asia/Kolkata", ...Intl.supportedValuesOf("timeZone")])].sort();

  return (
    <form onSubmit={save} className={card}>
      <h2 className="font-semibold text-slate-900">Opening hours</h2>
      <p className="text-sm text-slate-500 mt-1">
        {isNew
          ? "These are only suggestions until you save them. Nobody can book before that."
          : "Customers can only book within these hours. If you close after midnight, enter that closing time on the day you open."}
      </p>
      <div className="mt-3">
        <HoursEditor hours={draft.hours} onChange={(hours) => change({ hours })} />
      </div>

      <div className="mt-5 grid sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="closed-date" className={label}>Days off and holidays</label>
          <div className="flex gap-2">
            <input id="closed-date" type="date" value={closedDate} onChange={(e) => setClosedDate(e.target.value)} className={field} />
            <button
              type="button"
              disabled={!closedDate}
              onClick={() => {
                change({ closed_dates: [...new Set([...draft.closed_dates, closedDate])].sort() });
                setClosedDate("");
              }}
              className={quietButton}
            >
              Add
            </button>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {draft.closed_dates.map((day) => (
              <li key={day} className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 bg-slate-100 rounded-full text-sm text-slate-700">
                {longDate(day)}
                <button type="button" aria-label={`Open on ${longDate(day)} after all`} onClick={() => change({ closed_dates: draft.closed_dates.filter((d) => d !== day) })} className="p-0.5 rounded-full hover:bg-slate-200 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-4">
          <div>
            <label htmlFor="appointment-minutes" className={label}>Usual length of a booking, in minutes</label>
            <input id="appointment-minutes" type="number" required min={5} max={1440} value={draft.appointment_minutes} onChange={(e) => change({ appointment_minutes: e.target.value })} className={`${field} w-28`} />
          </div>
          <div>
            <label htmlFor="timezone" className={label}>Time zone</label>
            <select id="timezone" value={draft.timezone} onChange={(e) => change({ timezone: e.target.value })} className={`${field} w-full`}>
              {zones.map((zone) => <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy && <Loader2 className="w-4 h-4 animate-spin" />} Save hours
        </button>
        <Notice {...result} />
      </div>
    </form>
  );
}

function Services({ settings, onChange }: Props) {
  const [error, setError] = useState<string | null>(null);

  const save = async (id: string, value: string) => {
    const minutes = value ? Number(value) : null;
    if (settings.services.find((s) => s.id === id)?.minutes === minutes) return;
    setError(null);
    try {
      await api.setServiceMinutes(id, minutes);
      onChange({ ...settings, services: settings.services.map((s) => (s.id === id ? { ...s, minutes } : s)) });
    } catch (err) {
      setError(message(err));
    }
  };

  return (
    <section className={card}>
      <h2 className="font-semibold text-slate-900">How long each service takes</h2>
      <p className="text-sm text-slate-500 mt-1">
        {settings.services.length
          ? "Leave a service empty to use the usual length. Changes are saved as you go."
          : "Add your services in the Product Catalog, and they will show up here."}
      </p>
      <ul className="mt-3 divide-y divide-slate-100">
        {settings.services.map((service) => (
          <li key={service.id} className="py-2.5 flex items-center justify-between gap-4">
            <label htmlFor={`minutes-${service.id}`} className="text-sm text-slate-800">{service.name}</label>
            <span className="flex items-center gap-2 text-sm text-slate-500">
              <input
                id={`minutes-${service.id}`}
                type="number"
                min={5}
                max={1440}
                defaultValue={service.minutes ?? ""}
                placeholder={String(settings.appointment_minutes)}
                onBlur={(e) => save(service.id, e.target.value)}
                className={`${field} w-24`}
              />
              min
            </span>
          </li>
        ))}
      </ul>
      <Notice error={error} />
    </section>
  );
}
