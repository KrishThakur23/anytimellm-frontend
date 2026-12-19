"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Plus } from "lucide-react";
import { api } from "@/lib/api";
import type { CalendarBooking, CalendarDay } from "@/lib/api";
import { displayPhone } from "@/lib/contact";
import { addDays, clockTime, longDate } from "@/lib/time";
import { card, field, label, primaryButton, quietButton } from "@/components/ui/forms";
import Notice from "@/components/ui/Notice";

const REFRESH_MS = 15_000;

const message = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Try again.");

export default function DayView({ businessId }: { businessId: string }) {
  const [date, setDate] = useState<string>(); // today in the business's zone, until another day is chosen
  const [day, setDay] = useState<CalendarDay | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const load = useCallback(async () => {
    try {
      const loaded = await api.getCalendarDay(date);
      // Ignore an answer about a day that is no longer on screen.
      return () => setDay(loaded);
    } catch (err) {
      return () => setError(message(err));
    }
  }, [date]);

  useEffect(() => {
    let isCurrent = true;
    const refresh = () => load().then((show) => { if (isCurrent) show(); });
    refresh();
    const timer = setInterval(refresh, REFRESH_MS); // the AI books at any moment
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [load]);

  const go = (to: string) => {
    setError(null);
    setDate(to);
  };

  const remove = async (booking: CalendarBooking) => {
    const who = booking.customer_name ?? "the customer";
    if (booking.order_id && !confirm(`Cancel this booking? We'll tell ${who} on WhatsApp.`)) return;
    setError(null);
    try {
      if (booking.order_id) {
        const { notification_error } = await api.updateOrderStatus(businessId, booking.order_id, "cancelled");
        if (notification_error) setError(`Cancelled, but ${who} wasn't told on WhatsApp. ${notification_error}`);
      } else {
        await api.freeUpTime(booking.id);
      }
    } catch (err) {
      setError(message(err));
    }
    (await load())();
  };

  if (!day) {
    return error ? <Notice error={error} /> : <Loader2 aria-label="Loading" className="w-5 h-5 animate-spin text-slate-400" />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Previous day" onClick={() => go(addDays(day.date, -1))} className={quietButton}><ChevronLeft className="w-4 h-4" /></button>
          <input type="date" aria-label="Day" value={day.date} onChange={(e) => e.target.value && go(e.target.value)} className={field} />
          <button type="button" aria-label="Next day" onClick={() => go(addDays(day.date, 1))} className={quietButton}><ChevronRight className="w-4 h-4" /></button>
          {day.date !== day.today && <button type="button" onClick={() => go(day.today)} className={quietButton}>Today</button>}
        </div>
        {day.bookables.length > 0 && (
          <button type="button" onClick={() => setIsAdding(!isAdding)} className={primaryButton}><Plus className="w-4 h-4" /> Block time</button>
        )}
      </div>
      <h2 className="font-semibold text-slate-900">
        {longDate(day.date)}{day.closed && <span className="text-amber-700 font-medium"> · Day off</span>}
      </h2>
      <Notice error={error} />

      {isAdding && <BlockTime key={day.date} day={day} onDone={async () => { setIsAdding(false); (await load())(); }} />}

      {day.bookables.length === 0 && day.classes.length === 0 && (
        <p className={`${card} text-sm text-slate-600`}>
          Nothing to show yet. Add people, tables or rooms under Hours &amp; people, or link a calendar under Class schedule.
        </p>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {day.bookables.map((bookable) => (
          <section key={bookable.id} className={card}>
            <h3 className="font-medium text-slate-900">{bookable.name}</h3>
            <p className="text-sm text-slate-500">
              {bookable.open.length
                ? bookable.open.map((span) => `${clockTime(span.starts_at)} to ${clockTime(span.ends_at)}`).join(", ")
                : "Not working"}
            </p>
            <ul className="mt-3 space-y-2">
              {bookable.bookings.map((booking) => <BookingRow key={booking.id} booking={booking} onRemove={() => remove(booking)} />)}
              {bookable.bookings.length === 0 && <li className="text-sm text-slate-500">No bookings</li>}
            </ul>
          </section>
        ))}
        {day.classes.map((session) => (
          <section key={session.id} className={card}>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-medium text-slate-900">{session.title}</h3>
              {session.places !== null && (
                <span className="text-sm font-medium text-slate-700 whitespace-nowrap">{session.taken} of {session.places} booked</span>
              )}
            </div>
            <p className="text-sm text-slate-500">
              {[session.all_day ? "All day" : `${clockTime(session.starts_at)} to ${clockTime(session.ends_at)}`, session.location].filter(Boolean).join(" · ")}
            </p>
            {session.is_removed && (
              <p className="mt-2 text-sm text-amber-800">This is no longer in your linked calendar, but people had booked it. Let them know.</p>
            )}
            <ul className="mt-3 space-y-2">
              {session.bookings.map((booking) => <BookingRow key={booking.id} booking={booking} showTime={booking.starts_at !== session.starts_at} onRemove={() => remove(booking)} />)}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function BookingRow({ booking, onRemove, showTime }: { booking: CalendarBooking; onRemove: () => void; showTime?: boolean }) {
  const inClass = booking.bookable_id === null;
  return (
    <li className={`flex items-start justify-between gap-3 rounded-lg px-3 py-2 ${booking.order_id ? "bg-purple-50" : "bg-slate-100"}`}>
      <div className="min-w-0 text-sm">
        {!inClass && <p className="font-medium text-slate-900">{clockTime(booking.starts_at)} to {clockTime(booking.ends_at)}</p>}
        <p className="text-slate-700">
          {booking.order_id ? [booking.customer_name, displayPhone(booking.customer_phone ?? undefined)].filter(Boolean).join(", ") : booking.title}
        </p>
        {booking.order_id && !inClass && <p className="text-slate-500">{booking.title}</p>}
        {booking.people > 1 && <p className="text-slate-500">{booking.people} people</p>}
        {showTime && <p className="text-amber-800">Was told {clockTime(booking.starts_at)}</p>}
      </div>
      <button type="button" onClick={onRemove} className="text-sm text-slate-500 hover:text-red-700 cursor-pointer shrink-0">
        {booking.order_id ? "Cancel" : "Remove"}
      </button>
    </li>
  );
}

function BlockTime({ day, onDone }: { day: CalendarDay; onDone: () => void }) {
  const [bookableId, setBookableId] = useState(day.bookables[0].id);
  const [from, setFrom] = useState("13:00");
  const [to, setTo] = useState("14:00");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    // An end before the start means the next day, as with opening hours.
    const lastDay = to > from ? day.date : addDays(day.date, 1);
    try {
      await api.takeTime({ bookable_id: bookableId, starts_at: `${day.date}T${from}`, ends_at: `${lastDay}T${to}`, note });
      onDone();
    } catch (err) {
      setError(message(err));
    }
  };

  return (
    <form onSubmit={save} className={card}>
      <p className="text-sm text-slate-500 mb-4">For walk-ins, phone bookings and breaks. The AI won&apos;t offer this time to anyone.</p>
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-3">
        <div>
          <label htmlFor="block-who" className={label}>Who or what</label>
          <select id="block-who" value={bookableId} onChange={(e) => setBookableId(e.target.value)} className={`${field} w-full`}>
            {day.bookables.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
        <div className="flex gap-3">
          <div><label htmlFor="block-from" className={label}>From</label><input id="block-from" type="time" required value={from} onChange={(e) => setFrom(e.target.value)} className={field} /></div>
          <div><label htmlFor="block-to" className={label}>To</label><input id="block-to" type="time" required value={to} onChange={(e) => setTo(e.target.value)} className={field} /></div>
        </div>
        <div className="flex-1 sm:min-w-40">
          <label htmlFor="block-note" className={label}>Note (only you see it)</label>
          <input id="block-note" maxLength={255} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Lunch" className={`${field} w-full`} />
        </div>
        <button type="submit" className={primaryButton}>Block</button>
      </div>
      <div className="mt-3"><Notice error={error} /></div>
    </form>
  );
}
