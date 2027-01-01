"use client";

import { useRef, useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { Lead, LeadContact } from "@/lib/api";
import { displayPhone } from "@/lib/contact";
import { addDays, longDate, timestamp } from "@/lib/time";
import {
  card,
  field,
  iconButton,
  label,
  primaryButton,
  quietButton,
} from "@/components/ui/forms";
import Notice from "@/components/ui/Notice";

const PAGE_SIZE = 20;
const REFRESH_MS = 15_000;

const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;
const message = (err: unknown) =>
  err instanceof Error ? err.message : "Something went wrong. Try again.";

const stages = { new: "New", contacted: "Contacted", won: "Won", lost: "Lost" };
const filters = {
  all: "All",
  open: "Open",
  due: "Due now",
  unassigned: "Unassigned",
  ...stages,
};
export default function LeadsTab({ due = false }: { due?: boolean }) {
  const [page, setPage] = useState(1);
  const [stage, setStage] = useState(due ? "due" : "open");
  const [sort, setSort] = useState("follow_up");
  const [search, setSearch] = useState("");
  const [contacts, setContacts] = useState<LeadContact[]>([]);
  const [results, setResults] = useState<Awaited<
    ReturnType<typeof api.getLeads>
  > | null>(null);
  const [error, setError] = useState("");
  const [contactError, setContactError] = useState("");
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState("");
  const version = useRef(0);

  useEffect(() => {
    api
      .getLeadContacts()
      .then(setContacts, (err) => setContactError(message(err)));
  }, []);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      const id = ++version.current;
      try {
        const data = await api.getLeads(page, PAGE_SIZE, {
          stage,
          sort,
          q: search.trim(),
        });
        if (!active || version.current !== id) return;
        if (!data.counts || !data.business_today)
          throw new Error("Update the backend to use the new leads dashboard.");
        const last = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
        if (page > last) {
          setPage(last);
          return;
        }
        setResults(data);
        setError("");
      } catch (err) {
        if (active && version.current === id) setError(message(err));
      } finally {
        if (active) timer = setTimeout(refresh, REFRESH_MS);
      }
    }
    timer = setTimeout(refresh, search ? 250 : 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, stage, sort, search, revision]);

  async function change(id: string, request: () => Promise<Lead>) {
    setBusy(id);
    try {
      await request();
      version.current++;
      setRevision((v) => v + 1);
    } finally {
      setBusy("");
    }
  }

  function select(key: string) {
    setStage(key);
    setPage(1);
  }

  return (
    <div className="space-y-5 text-left">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">Lead pipeline</h2>
        <button
          className={quietButton}
          onClick={() => setRevision((v) => v + 1)}
        >
          Refresh
        </button>
      </header>
      <p className="text-sm text-slate-600">
        New leads are due today. Your first WhatsApp reply marks them contacted
        and sets a reminder for two days later. Custom dates take priority.
      </p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["open", "Open leads", results?.counts.open],
          ["due", "Follow-ups due", results?.counts.due],
          [
            "open",
            "Estimated open value",
            results && rupees(results.open_value),
          ],
          ["won", "Won leads", results?.counts.won],
        ].map(([key, title, value]) => (
          <button
            key={title}
            onClick={() => select(String(key))}
            className="rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-emerald-500"
          >
            <span className="block text-xs font-medium text-slate-600">
              {title}
            </span>
            <strong
              className={`mt-2 block text-xl tabular-nums [overflow-wrap:anywhere] ${key === "due" && value ? "text-amber-700" : key === "won" ? "text-emerald-700" : "text-slate-900"}`}
            >
              {value ?? "—"}
            </strong>
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-3 lg:flex-row">
        <input
          type="search"
          aria-label="Search leads"
          placeholder="Search name, phone, interest or notes"
          maxLength={100}
          className={field + " min-w-0 flex-1"}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          className={field}
          aria-label="Sort leads"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
        >
          <option value="follow_up">Priority first</option>
          <option value="latest">Newest first</option>
          <option value="value">Highest value</option>
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        {Object.entries(filters).map(([key, title]) => (
          <button
            key={key}
            aria-pressed={stage === key}
            onClick={() => select(key)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${stage === key ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700"}`}
          >
            {title} {results?.counts[key]}
          </button>
        ))}
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium text-emerald-800">
          Team routing ({contacts.length})
          {!contacts.length &&
            !contactError &&
            " · Add someone to receive WhatsApp alerts"}
        </summary>
        <Team contacts={contacts} onChange={setContacts} />
      </details>
      <Notice error={contactError || error} />
      {!results ? (
        !error && <Loader2 className="size-5 animate-spin" />
      ) : !results.total ? (
        <p className={card + " text-sm text-slate-600"}>
          {search || results.counts.all > 0
            ? "No matching leads. Try another filter or search."
            : "No leads yet. Customer enquiries captured by your assistant will appear here."}
        </p>
      ) : (
        <ul className="space-y-3">
          {results.items.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              today={results.business_today}
              contacts={contacts}
              disabled={!!busy}
              change={(request) => change(lead.id, request)}
            />
          ))}
        </ul>
      )}
      {results && results.total > PAGE_SIZE && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <button
            disabled={page === 1}
            className={quietButton}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          Page {page} of {Math.ceil(results.total / PAGE_SIZE)}
          <button
            disabled={page * PAGE_SIZE >= results.total}
            className={quietButton}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
function Team({
  contacts,
  onChange,
}: {
  contacts: LeadContact[];
  onChange: (contacts: LeadContact[]) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [minValue, setMinValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const added = await api.addLeadContact({
        name,
        phone,
        min_value: Number(minValue),
      });
      onChange([...contacts, added].sort((a, b) => b.min_value - a.min_value));
      setName("");
      setPhone("");
      setMinValue("");
    } catch (err) {
      setError(message(err));
    }
  };

  const remove = async (contact: LeadContact) => {
    setError(null);
    try {
      await api.removeLeadContact(contact.id);
      onChange(contacts.filter((c) => c.id !== contact.id));
    } catch (err) {
      setError(message(err));
    }
  };

  return (
    <section className={card}>
      <h2 className="font-semibold text-slate-900">Who gets which leads</h2>
      <p className="text-sm text-slate-500 mt-1 max-w-2xl">
        A lead goes to the person with the highest amount it reaches. People
        with the same amount take turns. Add someone at ₹0 to cover small leads
        and ones without a known value. The AI doesn&apos;t reply to messages
        from these numbers.
      </p>
      <ul className="mt-4 divide-y divide-slate-100">
        {contacts.map((contact) => (
          <li
            key={contact.id}
            className="py-2.5 flex items-center justify-between gap-3"
          >
            <div className="text-sm">
              <p className="font-medium text-slate-900">{contact.name}</p>
              <p className="text-slate-500">
                +{contact.phone} ·{" "}
                {contact.min_value
                  ? `from ${rupees(contact.min_value)}`
                  : "any amount"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => remove(contact)}
              aria-label={`Remove ${contact.name}`}
              className={iconButton}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </li>
        ))}
      </ul>
      <form
        onSubmit={add}
        className="mt-4 flex flex-col lg:flex-row lg:items-end gap-3"
      >
        <div className="min-w-0 flex-1">
          <label htmlFor="lead-name" className={label}>
            Name
          </label>
          <input
            id="lead-name"
            required
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`${field} w-full`}
          />
        </div>
        <div className="min-w-0 flex-1">
          <label htmlFor="lead-phone" className={label}>
            WhatsApp number
          </label>
          <input
            id="lead-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className={`${field} w-full`}
          />
        </div>
        <div className="sm:w-40">
          <label htmlFor="lead-value" className={label}>
            Leads from (₹)
          </label>
          <input
            id="lead-value"
            type="number"
            min={0}
            value={minValue}
            onChange={(e) => setMinValue(e.target.value)}
            placeholder="0"
            className={`${field} w-full`}
          />
        </div>
        <button type="submit" className={primaryButton}>
          <Plus className="w-4 h-4" /> Add
        </button>
      </form>
      <div className="mt-3">
        <Notice error={error} />
      </div>
    </section>
  );
}

function LeadCard({
  lead,
  today,
  contacts,
  disabled,
  change,
}: {
  lead: Lead;
  today: string;
  contacts: LeadContact[];
  disabled: boolean;
  change: (request: () => Promise<Lead>) => Promise<void>;
}) {
  const [draft, setDraft] = useState<{ notes: string; date: string } | null>(
    null,
  );
  const [error, setError] = useState("");
  const closed = lead.status === "won" || lead.status === "lost";
  const due = lead.follow_up_on;
  const phone = lead.customer_phone.replace(/^\+/, "");
  const firstName = lead.customer_name?.trim().split(/\s+/)[0];
  const hello =
    firstName &&
    /^\p{L}[\p{L}\p{M}-]{0,29}$/u.test(firstName) &&
    !/^(customer|unknown|whatsapp)$/i.test(firstName)
      ? "Hi " + firstName + "!"
      : "Hello!";
  const greeting =
    lead.status === "new"
      ? "Thanks for your enquiry. Would you prefer details here or a quick call?"
      : "Just checking in about your enquiry. Is there anything else I can help with?";
  async function submit(request: () => Promise<Lead>, close = false) {
    setError("");
    try {
      await change(request);
      if (close) setDraft(null);
    } catch (err) {
      setError(message(err));
    }
  }
  return (
    <li
      className={card + " min-w-0 space-y-3 text-sm [overflow-wrap:anywhere]"}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">
            {lead.customer_name || "Unknown customer"}
          </h2>
          <p className="text-xs text-slate-500">
            {displayPhone(lead.customer_phone)} · {timestamp(lead.created_at)}
          </p>
        </div>
        {lead.value !== null && (
          <strong className="text-lg text-emerald-700">
            {rupees(lead.value)}
          </strong>
        )}
      </div>
      <p className="whitespace-pre-line">{lead.interest}</p>
      {due && (
        <p
          className={
            due <= today ? "font-semibold text-amber-800" : "text-slate-600"
          }
        >
          {due < today ? "Overdue" : due === today ? "Due today" : "Follow up"}{" "}
          · {longDate(due)}
        </p>
      )}
      {!draft && lead.notes && (
        <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-slate-700">
          {lead.notes}
        </p>
      )}
      <div className="text-xs text-slate-600">
        {lead.assigned_name || "Unassigned"}
        {lead.alerted_at && " · Notified " + timestamp(lead.alerted_at)}
        {!closed && lead.alert_error && (
          <span className="text-amber-800"> · {lead.alert_error}</span>
        )}
        {!closed && lead.is_alert_waiting && " · Alert pending"}
      </div>
      <fieldset
        disabled={disabled}
        className="flex min-w-0 flex-wrap items-center gap-2 border-t border-slate-100 pt-3"
      >
        {!closed && !draft && (
          <>
            {/^[1-9]\d{7,14}$/.test(phone) && (
              <a
                className="rounded-lg bg-emerald-700 px-3 py-2 font-semibold text-white hover:bg-emerald-800"
                target="_blank"
                rel="noopener noreferrer"
                title="Review the draft in WhatsApp before sending"
                href={
                  "https://wa.me/" +
                  phone +
                  "?text=" +
                  encodeURIComponent(hello + " " + greeting)
                }
              >
                Draft WhatsApp reply ↗
              </a>
            )}
            {(!due || due <= today) && (
              <button
                className={quietButton}
                onClick={() =>
                  void submit(() =>
                    api.updateLead(lead.id, {
                      follow_up_on: addDays(today, 1),
                    }),
                  )
                }
              >
                Remind tomorrow
              </button>
            )}
            {lead.status === "new" && (
              <button
                className={quietButton}
                onClick={() =>
                  void submit(() =>
                    api.updateLead(lead.id, { status: "contacted" }),
                  )
                }
              >
                Mark contacted
              </button>
            )}
          </>
        )}
        <select
          aria-label="Lead stage"
          className={field}
          value={lead.status}
          disabled={!!draft}
          onChange={(e) => {
            const status = e.target.value as Lead["status"];
            void submit(() => api.updateLead(lead.id, { status }));
          }}
        >
          {Object.entries(stages).map(([key, title]) => (
            <option key={key} value={key}>
              {title}
            </option>
          ))}
        </select>
        {!closed && contacts.length > 0 && (
          <select
            aria-label="Send this lead to"
            className={field + " max-w-full"}
            value=""
            onChange={(e) => {
              const id = e.target.value;
              void submit(() => api.assignLead(lead.id, id));
            }}
          >
            <option value="" disabled>
              Send to…
            </option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
        {!draft && (
          <button
            className={quietButton}
            onClick={() =>
              setDraft({ notes: lead.notes || "", date: due || "" })
            }
          >
            {closed ? "Notes" : "Notes & follow-up"}
          </button>
        )}
        {closed && /^[1-9]\d{7,14}$/.test(phone) && (
          <a
            className="px-2 py-2 font-semibold text-emerald-700"
            href={"https://wa.me/" + phone}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open WhatsApp ↗
          </a>
        )}
      </fieldset>
      {draft && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(
              () =>
                api.updateLead(lead.id, {
                  notes: draft.notes,
                  ...(draft.date !== (due || "")
                    ? { follow_up_on: draft.date || null }
                    : {}),
                }),
              true,
            );
          }}
        >
          <label className="block">
            Team notes
            <textarea
              rows={3}
              maxLength={2000}
              className={field + " mt-1 w-full"}
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
            />
          </label>
          {!closed && (
            <label className="block">
              Follow-up date
              <input
                className={field + " mt-1 block max-w-full"}
                type="date"
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
              />
            </label>
          )}
          <p className="text-xs text-slate-500">
            Visible to your team only. No message will be sent.
          </p>
          <div className="flex gap-2">
            <button disabled={disabled} className={primaryButton}>
              Save
            </button>
            <button
              disabled={disabled}
              type="button"
              className={quietButton}
              onClick={() => {
                setDraft(null);
                setError("");
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      <Notice error={error} />
    </li>
  );
}
