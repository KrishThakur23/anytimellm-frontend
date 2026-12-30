"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { api, type WhatsAppLink } from "@/lib/api";
import MetaSignup from "./MetaSignup";

export default function WhatsAppLinkCard() {
  const [link, setLink] = useState<WhatsAppLink>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sequence = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++sequence.current;
    try {
      const state = await api.getWhatsAppLink();
      if (sequence.current === id) setLink(state);
    } catch {
      if (sequence.current === id) setLink(undefined);
    }
  }, []);

  useEffect(() => {
    if (busy) return;
    const timer = setTimeout(refresh, 0);
    const poll = setInterval(refresh, 30000);
    return () => { clearTimeout(timer); clearInterval(poll); };
  }, [busy, refresh]);

  async function press(request: () => Promise<WhatsAppLink>) {
    ++sequence.current;
    setBusy(true);
    setError("");
    try {
      const result = await request();
      setLink(result);
      if (result.status === "unlinked") window.dispatchEvent(new Event("whatsapp-disconnected"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update WhatsApp. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const active = link?.status === "linked";
  return <div className="space-y-4 text-left text-slate-800" aria-live="polite">
    {(error || link?.diagnostic) && <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{error || link?.diagnostic}</p>}
    {!link ? <button type="button" onClick={refresh}>Check WhatsApp connection</button>
      : link.status === "unlinked" ? <>
          <p className="text-sm text-slate-600">For eligible workspaces, connecting starts a 7-day trial. One trial per verified number. No payment details required.</p>
          <MetaSignup busy={busy} press={press} />
        </>
      : <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 font-semibold">
            {active ? <CheckCircle2 className="text-emerald-700" /> : <AlertCircle className="text-amber-600" />}
            {active ? "WhatsApp connected" : "WhatsApp needs attention"}
          </h3>
          <p className="mt-2 break-words text-sm">{[link.name, link.phone && "+" + link.phone, "Meta Cloud API"].filter(Boolean).join(" · ")}</p>
          <p className="mt-1 text-sm text-slate-600">{active ? "View conversations and take over in Live Chats." : "Check WhatsApp Manager before reconnecting."}</p>
        </div>
        <button type="button" disabled={busy} className="rounded-lg border px-4 py-2 text-sm font-medium"
          onClick={() => {
            if (confirm("Disconnect WhatsApp from AnytimeLLM and delete its saved token? The current chats will be archived and hidden from Live Chats. Your phone stays registered. Manage Meta permissions separately.")) void press(api.unlinkWhatsApp);
          }}>Disconnect</button>
      </section>}
  </div>;
}
