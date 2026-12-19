"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { Lead, LeadContact } from "@/lib/api";
import { displayPhone } from "@/lib/contact";
import { timestamp } from "@/lib/time";
import { card, field, iconButton, label, primaryButton, quietButton } from "@/components/ui/forms";
import Notice from "@/components/ui/Notice";

const PAGE_SIZE = 20;
const REFRESH_MS = 15_000;

const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;
const message = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Try again.");

export default function LeadsTab() {
  const [page, setPage] = useState(1);
  const [leads, setLeads] = useState<{ items: Lead[]; total: number } | null>(null);
  const [contacts, setContacts] = useState<LeadContact[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => api.getLeads(page, PAGE_SIZE), [page]);

  useEffect(() => {
    let isCurrent = true;
    const refresh = () =>
      load().then(
        (loaded) => { if (isCurrent) setLeads(loaded); },
        (err) => { if (isCurrent) setError(message(err)); }
      );
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [load]);

  useEffect(() => {
    api.getLeadContacts().then(setContacts, (err) => setError(message(err)));
  }, []);

  const change = async (request: Promise<Lead>) => {
    setError(null);
    try {
      const updated = await request;
      setLeads((previous) => previous && { ...previous, items: previous.items.map((l) => (l.id === updated.id ? updated : l)) });
    } catch (err) {
      setError(message(err));
    }
  };

  return (
    <div className="space-y-6 text-left pb-12">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">Leads</h1>
        <p className="text-sm text-slate-500 mt-1 max-w-2xl">
          When a customer is seriously interested, the AI notes what they want and what it&apos;s worth, and tells the right
          person on your team on WhatsApp.
        </p>
      </div>

      <Team contacts={contacts} onChange={setContacts} />

      <Notice error={error} />
      {!leads ? (
        !error && <Loader2 aria-label="Loading" className="w-5 h-5 animate-spin text-slate-400" />
      ) : leads.total === 0 ? (
        <p className={`${card} text-sm text-slate-600`}>
          {contacts.length ? "No leads yet. They show up here as the AI finds them." : "Add someone above, and the AI starts looking for leads."}
        </p>
      ) : (
        <ul className="space-y-3">
          {leads.items.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              contacts={contacts}
              onStatus={(status) => change(api.setLeadStatus(lead.id, status))}
              onAssign={(contactId) => change(api.assignLead(lead.id, contactId))}
            />
          ))}
        </ul>
      )}
      {leads && leads.total > PAGE_SIZE && (
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className={quietButton}>Previous</button>
          Page {page} of {Math.ceil(leads.total / PAGE_SIZE)}
          <button type="button" disabled={page * PAGE_SIZE >= leads.total} onClick={() => setPage(page + 1)} className={quietButton}>Next</button>
        </div>
      )}
    </div>
  );
}

function Team({ contacts, onChange }: { contacts: LeadContact[]; onChange: (contacts: LeadContact[]) => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [minValue, setMinValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const added = await api.addLeadContact({ name, phone, min_value: Number(minValue) });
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
        A lead goes to the person with the highest amount it reaches. People with the same amount take turns. Add someone
        at ₹0 to cover small leads and ones without a known value. The AI doesn&apos;t reply to messages from these numbers.
      </p>
      <ul className="mt-4 divide-y divide-slate-100">
        {contacts.map((contact) => (
          <li key={contact.id} className="py-2.5 flex items-center justify-between gap-3">
            <div className="text-sm">
              <p className="font-medium text-slate-900">{contact.name}</p>
              <p className="text-slate-500">+{contact.phone} · {contact.min_value ? `from ${rupees(contact.min_value)}` : "any amount"}</p>
            </div>
            <button type="button" onClick={() => remove(contact)} aria-label={`Remove ${contact.name}`} className={iconButton}><Trash2 className="w-4 h-4" /></button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-4 flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1"><label htmlFor="lead-name" className={label}>Name</label><input id="lead-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={`${field} w-full`} /></div>
        <div className="flex-1"><label htmlFor="lead-phone" className={label}>WhatsApp number</label><input id="lead-phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className={`${field} w-full`} /></div>
        <div className="sm:w-40"><label htmlFor="lead-value" className={label}>Leads from (₹)</label><input id="lead-value" type="number" min={0} value={minValue} onChange={(e) => setMinValue(e.target.value)} placeholder="0" className={`${field} w-full`} /></div>
        <button type="submit" className={primaryButton}><Plus className="w-4 h-4" /> Add</button>
      </form>
      <div className="mt-3"><Notice error={error} /></div>
    </section>
  );
}

interface LeadCardProps {
  lead: Lead;
  contacts: LeadContact[];
  onStatus: (status: Lead["status"]) => void;
  onAssign: (contactId: string) => void;
}

function LeadCard({ lead, contacts, onStatus, onAssign }: LeadCardProps) {
  const isDone = lead.status === "contacted";
  const alert = lead.alerted_at
    ? `${lead.assigned_name} was told on ${timestamp(lead.alerted_at)}`
    : lead.alert_error
      ? `${lead.assigned_name ? `For ${lead.assigned_name}. ` : ""}${lead.alert_error}${lead.is_alert_waiting ? " We'll try again." : ""}`
      : lead.is_alert_waiting
        ? `Telling ${lead.assigned_name}...`
        : "Nobody covers this amount yet";

  return (
    <li className={card}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="min-w-0 space-y-1 text-sm">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-semibold text-slate-900 text-base">{lead.customer_name || "Unknown customer"}</span>
            {lead.value !== null && <span className="font-semibold text-emerald-700">{rupees(lead.value)}</span>}
          </p>
          <p className="text-slate-500">{displayPhone(lead.customer_phone)} · {timestamp(lead.created_at)}</p>
          <p className="text-slate-800 whitespace-pre-line">{lead.interest}</p>
          <p className={lead.alert_error || !lead.assigned_name ? "text-amber-800" : "text-slate-500"}>{alert}</p>
        </div>
        <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
          <button type="button" onClick={() => onStatus(isDone ? "new" : "contacted")} className={isDone ? quietButton : primaryButton}>
            {isDone ? "Contacted. Undo" : "Mark as contacted"}
          </button>
          {contacts.length > 0 && (
            <select aria-label="Send this lead to" value="" onChange={(e) => onAssign(e.target.value)} className={field}>
              <option value="" disabled>Send to...</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
        </div>
      </div>
    </li>
  );
}
