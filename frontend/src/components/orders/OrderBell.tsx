"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { api, type AlertFeed, type AlertRow, type Order } from "@/lib/api";

const titles = ["New order", "Waiting for approval", "Urgent · still pending"];
const token = (row: AlertRow) => row.id + "-" + row.stage;
function summary(row: AlertRow) {
  const items = row.items.map(i => i.quantity + " × " + [i.name,i.size,i.color,i.date,i.time_slot].filter(Boolean).join(" ")).join(", ");
  const value = row.items.length && row.items.every(i => i.price != null)
    ? (row.items[0]?.currency || "₹") + row.items.reduce((sum,i) => sum + i.quantity * (i.price ?? 0),0).toLocaleString("en-IN")
    : "Quote needed";
  return [row.name, items, value].filter(Boolean).join(" · ");
}
function chime(ctx: AudioContext) {
  const tone = ctx.createOscillator(), volume = ctx.createGain();
  volume.gain.setValueAtTime(.08, ctx.currentTime);
  volume.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .4);
  tone.frequency.value = 740;
  tone.connect(volume).connect(ctx.destination);
  tone.start();
  tone.stop(ctx.currentTime + .4);
}

type Props = {
  business: string;
  setCount: (n: number) => void;
  showOrders: () => void;
  update: (id: string, status: Order["status"]) => Promise<void>;
  updating: string | null;
};

export default function OrderBell({business, setCount, showOrders, update, updating}: Props) {
  const [feed, setFeed] = useState<AlertFeed>();
  const [seen, setSeen] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<AlertRow>();
  const [offline, setOffline] = useState(false);
  const [push, setPush] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const storage = "order-alerts-" + business;
  const rows = feed?.rows ?? [];
  const unread = rows.filter(r => !seen.includes(token(r))).length;

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("open-order-alerts", show);
    return () => window.removeEventListener("open-order-alerts", show);
  }, []);

  useEffect(() => {
    let active = true, sequence = 0;
    let previous: string[] | undefined;
    const target = new URLSearchParams(location.search).get("review");
    const refresh = async () => {
      if (document.hidden) return;
      const current = ++sequence;
      try {
        const data = await api.orderAlerts();
        if (!active || sequence !== current || data.business !== business) return;
        if (target) data.rows.sort((a,b) => Number(b.id === target) - Number(a.id === target));
        if (!previous) {
          setSeen((localStorage.getItem(storage) || "").split(","));
          if (target) setOpen(true);
        }
        const fresh = data.rows.find(r => previous && !previous.includes(token(r)));
        previous = data.rows.map(token);
        if (fresh) {
          setToast(fresh);
          if (audio.current?.state === "running") chime(audio.current);
        }
        setFeed(data);
        setCount(data.total);
        setOffline(false);
      } catch {
        if (active && sequence === current) setOffline(true);
      }
    };
    void refresh();
    const timer = setInterval(refresh, 10000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("orders-changed", refresh);
    if ("serviceWorker" in navigator) void navigator.serviceWorker.getRegistration()
      .then(reg => reg?.pushManager?.getSubscription())
      .then(sub => { if (active && sub && localStorage.getItem("push-business") === business) setPush(true); })
      .catch(() => {});
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("orders-changed", refresh);
      document.removeEventListener("visibilitychange", refresh);
      void audio.current?.close();
      audio.current = null;
    };
  }, [business, setCount, storage]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), 9000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function togglePush() {
    setBusy(true);
    setError("");
    try {
      if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window))
        throw new Error("Push unavailable here. Try a supported browser or install this site on your home screen.");
      if (!push && await Notification.requestPermission() !== "granted")
        throw new Error("Allow notifications in your browser’s site settings first.");
      await navigator.serviceWorker.register("/order-sw.js");
      const reg = await navigator.serviceWorker.ready;
      const old = await reg.pushManager.getSubscription();
      if (old) {
        await api.unsubscribeOrders(old.endpoint);
        await old.unsubscribe();
      }
      localStorage.removeItem("push-business");
      if (!push && feed?.key) {
        const sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:feed.key});
        try { await api.subscribeOrders(sub); }
        catch (e) { await sub.unsubscribe(); throw e; }
        localStorage.setItem("push-business", business);
      }
      setPush(!push);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change browser alerts.");
    } finally { setBusy(false); }
  }
  function review() {
    setToast(undefined);
    setOpen(!open);
    if (!open) {
      const ids = rows.map(token);
      setSeen(ids);
      localStorage.setItem(storage, ids.join(","));
    }
  }

  return <div className="fixed right-16 top-3 z-[45] text-sm md:right-48">
    <button className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100" aria-expanded={open}
      aria-label={"Order alerts, " + unread + " unread"} onClick={review}>
      <Bell size={20} />
      {(unread > 0 || offline) && <span className="absolute -right-2 -top-1 rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">{offline ? "!" : unread}</span>}
    </button>
    {toast && !open && rows.some(r => r.id === toast.id) && <button role="status" onClick={review}
      className="fixed right-4 top-20 w-80 max-w-[90vw] rounded-2xl border border-emerald-200 bg-white p-4 text-left shadow-xl">
      <strong className="text-emerald-800">{titles[toast.stage]} · #{toast.id.slice(0,6)}</strong>
      <span className="block truncate">{summary(toast)}</span>Review order →
    </button>}
    {open && <>
      <button className="fixed inset-0 bg-slate-950/15" aria-label="Dismiss alerts" onClick={review}/>
      <aside className="fixed right-3 top-16 max-h-[80dvh] w-96 max-w-[94vw] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Pending orders · {feed?.total ?? "…"}</h2>
          <button aria-label="Close alerts" onClick={review}><X size={18}/></button></div>
        <div className="my-3 flex gap-3 font-semibold text-emerald-800">
          <button disabled={busy || !feed?.key} onClick={togglePush}>{push ? "Disable push" : "Enable browser push"}</button>
          <button onClick={() => {
            if (audio.current) { void audio.current.close(); audio.current = null; }
            else { audio.current = new AudioContext(); chime(audio.current); }
            setSound(!!audio.current);
          }}>{sound ? "Mute sound" : "Enable sound"}</button>
        </div>
        <p className="mb-3 text-xs text-slate-600">Reminders after 5 and 15 minutes. {feed?.email ? "Owner email enabled at 15 minutes." : "Email off."} {feed && !feed.key && "Push setup required."}</p>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {offline && <p role="alert">Alerts offline. Retrying…</p>}
        {feed && !rows.length && <p className="py-5 text-slate-500">No orders waiting for approval.</p>}
        {rows.map(r => <article key={r.id} className="border-t border-slate-200 py-4">
          <strong className={r.stage === 2 ? "text-red-700" : "text-slate-800"}>#{r.id.slice(0,6)} · {r.minutes} min</strong>
          <p className="my-1 break-words">{summary(r)}</p>
          <div className="mt-2 flex gap-4">
            <button className="rounded-lg bg-emerald-700 px-3 py-2 text-white" disabled={!!updating || offline}
              onClick={async () => { await update(r.id, "confirmed"); setOpen(false); showOrders(); }}>Confirm order</button>
          </div>
        </article>)}
        <button className="font-semibold text-emerald-800" onClick={() => {setOpen(false);showOrders();}}>View all orders →</button>
      </aside>
    </>}
  </div>;
}
