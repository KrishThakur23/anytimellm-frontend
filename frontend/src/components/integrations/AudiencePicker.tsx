"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { api, type WhatsAppAudience } from "@/lib/api";

export default function AudiencePicker({ setup, busy, children }: {
  setup: boolean; busy: boolean; children: (test: boolean) => ReactNode;
}) {
  const [rule, setRule] = useState<WhatsAppAudience>();
  const [editing, setEditing] = useState(false);
  const [number, setNumber] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api.getWhatsAppAudience().then(value => {
      if (!active) return;
      setRule(value);
      setNumber(value.tester ?? "");
      setEditing(setup && value.canEdit && value.mode === "live");
    }).catch(() => { if (active) setError("Could not verify test mode. Reload before connecting."); });
    return () => { active = false; };
  }, [setup]);

  if (!rule) return <p className="text-sm mb-4">{error || "Checking message settings…"}</p>;
  const test = rule.mode === "test";
  async function save(live: boolean) {
    const tester = number.replace(/[ ()-]/g, "");
    if (!live && !/^\+[1-9][0-9]{6,14}$/.test(tester)) {
      setError("Include the country code, for example +91 98765 43210.");
      return;
    }
    if (live && !confirm("Go live? AnytimeLLM can store and reply to messages from everyone, including friends and family.")) return;
    setSaving(true);
    setError("");
    try {
      const updated = await api.setWhatsAppAudience(live ? null : tester);
      setRule(updated);
      setNumber(updated.tester ?? "");
      setEditing(false);
    } catch {
      setError("Could not confirm the change. Reload to check which mode is active.");
    } finally {
      setSaving(false);
    }
  }
  return <>
    <section className="mb-5 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold text-slate-900">
          <ShieldCheck size={18} className="text-emerald-700" />
          {test ? "Test mode on" : setup && editing ? "Who should get replies?" : "Live mode"}
        </h3>
        {!editing && rule.canEdit && <button type="button" disabled={busy} className="underline" onClick={() => setEditing(true)}>
          {test ? "Change" : "Set up test mode"}
        </button>}
      </div>
      {test && <p className="mt-2">Only {rule.tester || "the selected tester"} can chat with the assistant. Other new messages are ignored.</p>}
      {!test && !setup && <p className="mt-2">All customers can receive replies while connected.</p>}
      {editing && <fieldset disabled={busy || saving} className="mt-3 space-y-3">
        <label className="block font-medium">
          Tester’s WhatsApp number
          <input type="tel" autoComplete="off" value={number} placeholder="+91 98765 43210"
            onChange={e => setNumber(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-3 text-base" />
        </label>
        <p>Enter the number you’ll send test messages from. Connect the business phone separately. Other new chats won’t appear in AnytimeLLM.</p>
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" className="rounded-lg bg-emerald-800 px-4 py-2 font-medium text-white" onClick={() => save(false)}>
            {saving ? "Saving…" : test ? "Save tester" : "Enable test mode"}
          </button>
          {(setup || test) && <button type="button" className="underline" onClick={() => save(true)}>Go live for everyone</button>}
          {(!setup || test) && <button type="button" onClick={() => { setEditing(false); setNumber(rule.tester ?? ""); setError(""); }}>Cancel</button>}
        </div>
        {error && <p role="alert" className="text-red-700">{error}</p>}
      </fieldset>}
      {setup && !rule.canEdit && <p>Ask the workspace owner to connect WhatsApp.</p>}
    </section>
    {setup && rule.canEdit && !editing && children(test)}
  </>;
}
