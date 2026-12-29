"use client";

import React, { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import AudiencePicker from "./AudiencePicker";
import MetaSignup from "./MetaSignup";
import Image from "next/image";
import { AlertCircle, CheckCircle2, Loader2, QrCode } from "lucide-react";
import { api } from "@/lib/api";
import type { WhatsAppLink } from "@/lib/api";

// WhatsApp replaces the code every 20 seconds, so check often while something is happening.
const ACTIVE_POLL_MS = 2000;
const IDLE_POLL_MS = 20000;
const IDLE: WhatsAppLink["status"][] = ["unlinked", "linked", "stopped"];

const REASONS: Record<string, string> = {
  expired: "The code ran out before it was scanned. Get a new one when your phone is ready.",
  failed: "WhatsApp didn't complete the link. Try again with a new code.",
  unreachable: "Couldn't reach WhatsApp. Try again in a minute.",
  logged_out: "AnytimeLLM was removed from Linked devices on your phone. Scan a new code to link it again.",
  already_linked: "This number is linked to another account. Unlink it there first, then scan a new code here.",
  moved: "This number was linked to another workspace, so it was disconnected here.",
  remove_on_phone: "Unlinked here, but WhatsApp couldn't be told. On your phone, open Linked devices and remove AnytimeLLM.",
  replaced: "This link was opened somewhere else, so it stopped here. Reconnect to use it here again.",
  refused: "WhatsApp closed this link. Open WhatsApp on your phone and check for a notice about your number.",
};

const primaryButton =
  "inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#128C7E] hover:bg-[#0F766A] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";
const quietButton =
  "px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

interface WhatsAppLinkCardProps {
  onLinked?: () => void;
}

/** Links a phone to this workspace by QR code, the way WhatsApp Web does, and shows how the link is doing. */
export default function WhatsAppLinkCard({ onLinked }: WhatsAppLinkCardProps) {
  // Each answer makes a new object, which is what schedules the next check below.
  const [state, setState] = useState<{ link: WhatsAppLink | null; error: string | null }>({ link: null, error: null });
  const [busy, setBusy] = useState(false);
  const latestRequest = useRef(0);
  const [signupError, setSignupError] = useState("");

  const update = useCallback(async (request: () => Promise<WhatsAppLink>) => {
    const id = ++latestRequest.current;
    let next: { link?: WhatsAppLink; error: string | null };
    try {
      next = { link: await request(), error: null };
    } catch (err) {
      next = { error: err instanceof Error ? err.message : "Something went wrong. Try again." };
    }
    // A slow check must not overwrite the result of a button pressed after it started.
    if (id === latestRequest.current) setState((previous) => ({ ...previous, ...next }));
  }, []);

  const { link, error } = state;
  useEffect(() => {
    if (busy) return;
    const delay = !link && !error ? 0 : link && !IDLE.includes(link.status) ? ACTIVE_POLL_MS : IDLE_POLL_MS;
    const timer = setTimeout(() => update(api.getWhatsAppLink), delay);
    return () => clearTimeout(timer);
  }, [busy, link, error, state, update]);

  const isLinked = link?.status === "linked";
  const announceLinked = useEffectEvent(() => onLinked?.());
  useEffect(() => {
    if (isLinked) announceLinked();
  }, [isLinked]);

  const press = async (request: () => Promise<WhatsAppLink>) => {
    setBusy(true);
    await update(request);
    setBusy(false);
  };
  const start = () => press(api.startWhatsAppLink);
  const unlink = () => {
    if (confirm(link?.provider === "meta" ? "Disconnect this workspace and remove its saved Meta token? Your phone app stays registered. Manage Meta permissions separately." : "Unlink WhatsApp? Your AI assistant will stop answering messages to this number.")) {
      press(api.unlinkWhatsApp);
    }
  };

  const notice = error ?? (link?.status === "unlinked" && signupError ? signupError : null) ?? link?.diagnostic ?? (link?.reason ? REASONS[link.reason] : null);

  return (
    <div className="@container text-left text-slate-800" aria-live="polite">
      {notice && (
        <div className="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-sm text-amber-900">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>{notice}</span>
        </div>
      )}

      {!link && !error && (
        <div className="flex items-center gap-2.5 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Checking WhatsApp...
        </div>
      )}

      {link && <AudiencePicker key={link.status === "unlinked" ? "setup" : "connected"}
        setup={link.status === "unlinked"} busy={busy}>
        {test => (
        <div className="space-y-5">
          <MetaSignup test={test} busy={busy} press={request => {
            setSignupError("");
            return press(async () => {
              try { return await request(); }
              catch (err) {
                if (err instanceof Error) setSignupError(err.message);
                throw err;
              }
            });
          }} />
          <div>
            <h3 className="text-lg font-bold text-slate-900">Link by QR code</h3>
            <p className="text-sm text-slate-500 mt-1 leading-relaxed">
              This unofficial connection works like WhatsApp Web. You can keep using WhatsApp on your phone.
            </p>
          </div>
          <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5 leading-relaxed">
            {!test && <li>
              <strong className="text-slate-800">Use your business number.</strong> Everyone who messages it can get an
              AI reply, including friends and family.
            </li>}
            <li>Group chats are ignored, and your past chats aren&apos;t imported.</li>
            <li>If you reply from your phone, the AI stays out of that chat for an hour.</li>
            <li>
              This uses Linked devices, not WhatsApp&apos;s official business API. WhatsApp doesn&apos;t approve
              automated tools like this and can restrict or ban a number, so don&apos;t link one you can&apos;t afford
              to lose.
            </li>
          </ul>
          <button type="button" onClick={start} disabled={busy} className={primaryButton}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
            Show QR code
          </button>
        </div>
        )}
      </AudiencePicker>}

      {(link?.status === "starting" || link?.status === "scan") && (
        <div className="flex flex-col @md:flex-row gap-6 items-center @md:items-start">
          <div className="w-full max-w-56 aspect-square shrink-0 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden">
            {link.qr ? (
              <Image src={link.qr} alt="QR code to scan with WhatsApp on your phone" width={224} height={224} unoptimized className="w-full h-auto" />
            ) : (
              <Loader2 className="w-6 h-6 animate-spin text-[#128C7E]" />
            )}
          </div>
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Scan with your phone</h3>
            <ol className="text-sm text-slate-600 space-y-2 list-decimal pl-5 leading-relaxed">
              <li>Open WhatsApp on the phone with your business number.</li>
              <li>
                On Android, tap the three dots, then <strong className="text-slate-800">Linked devices</strong>. On
                iPhone, go to Settings, then <strong className="text-slate-800">Linked devices</strong>.
              </li>
              <li>
                Tap <strong className="text-slate-800">Link a device</strong> and point the camera at this code.
              </li>
            </ol>
            <p className="text-xs text-slate-500">The code changes every few seconds. That&apos;s normal.</p>
            <p className="text-xs text-slate-500 sm:hidden">
              Is this the phone you want to link? Open this page on a computer or another phone, then scan from there.
            </p>
            <button type="button" onClick={() => press(api.unlinkWhatsApp)} disabled={busy} className={quietButton}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {link?.status === "linking" && (
        <div className="flex items-center gap-2.5 text-sm text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-[#128C7E]" /> Scanned. Keep WhatsApp open on your phone while
          it finishes linking.
        </div>
      )}

      {(link?.status === "linked" || link?.status === "reconnecting" || link?.status === "stopped") && (
        <div className="flex flex-col @md:flex-row @md:items-center justify-between gap-5">
          <div className="flex items-start gap-3">
            {isLinked ? (
              <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0 text-emerald-600" />
            ) : link.status === "reconnecting" ? (
              <Loader2 className="w-5 h-5 mt-0.5 shrink-0 animate-spin text-amber-500" />
            ) : (
              <AlertCircle className="w-5 h-5 mt-0.5 shrink-0 text-amber-500" />
            )}
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {isLinked ? "WhatsApp is linked" : link.status === "reconnecting" ? "Reconnecting to WhatsApp" : "WhatsApp is paused"}
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">
                {[link.provider === "meta" && "Meta Cloud API", link.name, link.phone && `+${link.phone}`].filter(Boolean).join(", ")}
              </p>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                {isLinked && "Follow along or step in from Live Chats."}
                {link.status === "reconnecting" && "The connection dropped. Messages sent in the meantime will come through once it's back."}
                {link.status === "stopped" && "Your AI assistant isn't receiving messages right now."}
              </p>
            </div>
          </div>
          <div className="flex gap-3 shrink-0">
            {link.status === "stopped" && link.provider !== "meta" && (
              <button type="button" onClick={start} disabled={busy} className={primaryButton}>
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Reconnect
              </button>
            )}
            <button type="button" onClick={unlink} disabled={busy} className={quietButton}>
              Unlink
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
