"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { api, type MetaConfig, type WhatsAppLink } from "@/lib/api";

type SDK = {
  init(options: object): void;
  login(callback: (r: { authResponse?: { code?: string } }) => void, options: object): void;
};
type FacebookWindow = Window & { FB?: SDK & { __buffer?: unknown }; fbAsyncInit?: () => void };
type Config = Extract<MetaConfig, { enabled: true }>;

function signup(sdk: SDK, config: Config, signal: AbortSignal, onSubmit: () => void) {
  return new Promise<WhatsAppLink>((resolve, reject) => {
    let code = "", account = "", phone = "";
    let settled = false;
    let missing: number | undefined;
    const timer = setTimeout(() => fail("Signup timed out. Start again with Meta."), 300000);
    function cleanup() {
      settled = true;
      window.clearTimeout(missing);
      clearTimeout(timer);
      window.removeEventListener("message", receive);
      signal.removeEventListener("abort", cancel);
    }
    function fail(reason: string) {
      cleanup();
      reject(new Error(reason));
    }
    function cancel() { fail("Meta signup cancelled."); }
    function finish() {
      if (settled || signal.aborted) return;
      if (!code || !account || !phone) {
        window.clearTimeout(missing);
        missing = window.setTimeout(() => fail(code
          ? "Meta returned login approval without the WhatsApp account and phone IDs. Retry Connect with Meta in this tab."
          : "Meta shared the number but login approval did not reach this tab. Retry Connect with Meta."), 30000);
        return;
      }
      cleanup();
      onSubmit();
      resolve(api.finishMetaSignup(code, account, phone));
    }
    function receive(e: MessageEvent) {
      if (!["https://www.facebook.com", "https://web.facebook.com", "https://m.facebook.com"].includes(e.origin)) return;
      let event;
      try { event = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; }
      if (event?.type !== "WA_EMBEDDED_SIGNUP") return;
      if (event.event === "CANCEL") return cancel();
      if (event.event === "ERROR") return fail("Meta could not complete signup. Check WhatsApp Manager.");
      if (!["FINISH", "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING"].includes(event.event)) return;
      const data = event.data;
      const ids = data?.messaging_account_ids;
      account = data?.waba_id || (ids?.length === 1 && ids[0]);
      phone = data?.phone_number_id;
      // Some FINISH payloads omit this flag. The backend validates it directly with Graph.
      if (!account || !phone || data.is_on_biz_app === false)
        return fail("Choose an existing WhatsApp Business app number and enable Coexistence.");
      finish();
    }
    signal.addEventListener("abort", cancel);
    window.addEventListener("message", receive);
    try {
      sdk.login(response => {
        if (settled) return;
        code = response?.authResponse?.code || "";
        if (!code) return cancel();
        finish();
      }, {
        config_id: config.configId, response_type: "code", override_default_response_type: true,
        extras: config.signupVersion === "v5" ? { version: "v5", setup: {} }
          : { setup: {}, sessionInfoVersion: "3", featureType: "whatsapp_business_app_onboarding" },
      });
    } catch {
      fail("Allow pop-ups and try connecting again.");
    }
  });
}

export default function MetaSignup({ busy, press }: {
  busy: boolean; press: (request: () => Promise<WhatsAppLink>) => Promise<void>;
}) {
  const [config, setConfig] = useState<MetaConfig>();
  const [waiting, setWaiting] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const attempt = useRef<AbortController | null>(null);
  useEffect(() => {
    const host = window as FacebookWindow;
    let disposed = false;
    let initialized = false;
    const previous = host.fbAsyncInit;
    const timeout = window.setTimeout(() => setFailed(true), 20000);
    api.getMetaConfig().then(options => {
      if (disposed) return;
      if (!options.enabled) {
        setConfig(options);
        clearTimeout(timeout);
        return;
      }
      // sdk.js installs a temporary queue. Its bundle replaces window.FB before fbAsyncInit.
      function initialize() {
        const fb = host.FB;
        if (disposed || initialized || !fb || fb.__buffer || !options.enabled) return;
        clearTimeout(timeout);
        try {
          fb.init({ appId: options.appId, version: options.version, xfbml: false, autoLogAppEvents: false });
          initialized = true;
          setReady(true);
        } catch {
          setFailed(true);
        }
      }
      host.fbAsyncInit = initialize;
      initialize();
      setConfig(options);
    }).catch(() => { if (!disposed) setFailed(true); });
    return () => {
      disposed = true;
      clearTimeout(timeout);
      host.fbAsyncInit = previous;
      attempt.current?.abort();
    };
  }, []);
  if (failed) return <p role="alert">Meta signup could not load. Check your browser settings and reload.</p>;
  if (!config) return <p>Loading WhatsApp settings…</p>;
  if (!config.enabled && config.staging) return <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">WhatsApp testing is restricted to a designated staging workspace and test number. No connection is available here.</p>;
  if (!config.enabled) return <p>Ask the workspace owner to check Meta signup settings.</p>;
  return (
    <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
      <Script src="https://connect.facebook.net/en_US/sdk.js" onError={() => setFailed(true)} onReady={() => (window as FacebookWindow).fbAsyncInit?.()} />
      {config.staging && <p role="alert" className="rounded-lg bg-amber-100 p-3 text-sm text-amber-950">Staging uses real WhatsApp messaging. Select only the designated test account and number. Never select a production account.</p>}
      <h3 className="font-bold text-slate-900">Keep using WhatsApp Business on your phone</h3>
      <p className="text-sm text-slate-700">Choose your business portfolio and existing WhatsApp Business number in Meta, then confirm on your phone. Once connected, new direct messages can be saved and answered automatically, including messages from friends and family. Past chats are not imported.</p>
      <button type="button" disabled={busy || !ready}
        className="rounded-lg px-4 py-3 bg-emerald-800 text-white font-medium disabled:opacity-60"
        onClick={() => {
          const sdk = (window as FacebookWindow).FB;
          if (!sdk || sdk.__buffer) return setFailed(true);
          if (attempt.current) return;
          const controller = new AbortController();
          attempt.current = controller;
          setWaiting(true);
          void press(() => signup(sdk, config, controller.signal, () => setWaiting(false))).finally(() => {
            attempt.current = null;
            setWaiting(false);
          });
        }}>{!ready ? "Loading Meta…" : waiting ? "Waiting for Meta…" : "Connect with Meta"}</button>
      {waiting && <button type="button" className="ml-3 underline" onClick={() => attempt.current?.abort()}>Cancel signup</button>}
    </section>
  );
}
