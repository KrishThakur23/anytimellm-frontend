"use client";

import { useState } from "react";
import {
  Store,
  Bot,
  ShoppingBag,
  MessageCircle,
  Bell,
  CreditCard,
  ArrowUpRight,
} from "lucide-react";
import { api, type Business } from "@/lib/api";
import SubscriptionNotice, {
  type Subscription,
} from "../overview/SubscriptionNotice";
import WhatsAppLinkCard from "./WhatsAppLinkCard";

const sections = [
  [
    "Business profile",
    Store,
    "Your assistant can share these details with customers.",
  ],
  ["AI replies", Bot, "Choose how your assistant speaks on WhatsApp."],
  ["Orders", ShoppingBag, "Set expectations before a customer orders."],
  ["WhatsApp", MessageCircle, "Manage your connection through Meta."],
  ["Notifications", Bell, "Get notified when orders need your attention."],
  ["Plan & usage", CreditCard, "Review your account and customer allowance."],
] as const;
const input =
  "mt-2 block w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const primary =
  "rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50";
function values(b: Business) {
  const prefs = b.api_settings || {};
  function text(key: string, fallback = ""): string {
    return typeof prefs[key] === "string" ? prefs[key] : fallback;
  }
  return {
    name: b.name,
    business_type: b.business_type || "",
    contact_phone: text("contact_phone"),
    address: text("address"),
    opening_hours: text("opening_hours"),
    ai_enabled: prefs.ai_enabled !== false,
    tone: text("tone", "Friendly"),
    language: text("language", "Match customer"),
    instructions: text("instructions"),
    accept_orders: prefs.accept_orders !== false,
    fulfillment: text("fulfillment"),
  };
}
type Form = ReturnType<typeof values>;
type Props = {
  activeBusiness: Business;
  onUpdateBusiness: (b: Business) => void;
  account: { role: string; email: string } | null;
  subscription: Subscription | null;
};
export default function IntegrationsTab({
  activeBusiness: b,
  onUpdateBusiness,
  account,
  subscription,
}: Props) {
  const [section, choose] = useState(0);
  const [draft, set] = useState(() => values(b));
  const [saving, busy] = useState(false);
  const [error, fail] = useState("");
  const [saved, success] = useState(false);
  const original = values(b);
  const changes = Object.fromEntries(
    Object.entries(draft).filter(([k, v]) => v !== original[k as keyof Form]),
  );
  const dirty = Object.keys(changes).length > 0;
  const edit = account?.role === "owner" || account?.role === "admin";
  const property = /^(real[ _]?estate|property)$/i.test(
    draft.business_type.trim(),
  );
  function change(key: keyof Form, value: string | boolean) {
    set({ ...draft, [key]: value });
    fail("");
    success(false);
  }
  async function save() {
    if (!draft.name.trim()) {
      choose(0);
      fail("Enter your business name.");
      return;
    }
    busy(true);
    fail("");
    try {
      const updated = await api.updateBusinessSettings(b.id, changes);
      onUpdateBusiness(updated);
      set(values(updated));
      success(true);
    } catch (e) {
      fail(
        e instanceof Error
          ? e.message
          : "Could not save settings. Please try again.",
      );
    } finally {
      busy(false);
    }
  }
  function field(
    key: keyof Form,
    label: string,
    maxLength: number,
    placeholder: string,
    rows?: number,
  ) {
    const props = {
      className: input,
      value: String(draft[key]),
      maxLength,
      placeholder,
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => change(key, e.target.value),
    };
    return (
      <label className="block min-w-0 text-sm font-medium">
        {label}
        {rows ? <textarea {...props} rows={rows} /> : <input {...props} />}
      </label>
    );
  }
  function options(
    key: "business_type" | "tone" | "language",
    label: string,
    list: string[],
  ) {
    return (
      <label className="block min-w-0 text-sm font-medium">
        {label}
        <select
          className={input}
          value={draft[key]}
          onChange={(e) => change(key, e.target.value)}
        >
          {Array.from(new Set([...list, draft[key]])).map((v) => (
            <option key={v} value={v}>
              {v || "Unspecified"}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function toggle(
    key: "ai_enabled" | "accept_orders",
    label: string,
    help: string,
  ) {
    return (
      <div className="flex items-start justify-between gap-4 rounded-xl bg-slate-50 p-4">
        <div>
          <h3 className="text-sm font-semibold">{label}</h3>
          <p className="mt-1 text-sm text-slate-600">{help}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-label={label}
          aria-checked={draft[key]}
          onClick={() => change(key, !draft[key])}
          className={
            "w-11 shrink-0 rounded-full p-1 " +
            (draft[key] ? "bg-emerald-700" : "bg-slate-400")
          }
        >
          <span
            className={
              "block size-4 rounded-full bg-white transition-transform " +
              (draft[key] ? "translate-x-5" : "")
            }
          />
        </button>
      </div>
    );
  }
  return (
    <div className="pb-10 text-slate-900">
      <h1 className="mb-5 text-2xl font-bold tracking-tight">Settings</h1>
      <div className="grid items-start gap-5 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav
          aria-label="Settings"
          className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1"
        >
          {sections.map(([name, Icon], i) => (
            <button
              key={name}
              aria-current={i === section ? "page" : undefined}
              onClick={() => {
                choose(i);
                success(false);
              }}
              className={
                "flex items-center gap-2 rounded-xl px-2 py-3 text-left text-sm font-medium sm:px-3 " +
                (i === section
                  ? "bg-emerald-100 text-emerald-900"
                  : "text-slate-600 hover:bg-white")
              }
            >
              <Icon size={17} className="shrink-0" />
              {name}
            </button>
          ))}
        </nav>
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <header className="border-b border-slate-100 p-5 sm:px-7">
            <h2 className="text-lg font-semibold">{sections[section][0]}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {sections[section][2]}
            </p>
          </header>
          <div className="space-y-5 p-5 sm:p-7">
            {section < 3 && !edit && (
              <p className="text-sm">
                Only owners and admins can edit these settings.
              </p>
            )}
            {section < 3 && (
              <fieldset
                disabled={!edit || saving}
                className="min-w-0 space-y-5"
              >
                {section === 0 && (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {field("name", "Business name", 100, "Business name")}
                      {options("business_type", "Industry", [
                        "",
                        "Retail",
                        "Restaurant",
                        "Jewellery",
                        "Real estate",
                        "Salon",
                        "Grocery",
                        "Clothing",
                        "General (others)",
                      ])}
                    </div>
                    {field(
                      "contact_phone",
                      "Public phone number",
                      40,
                      "Include country code",
                    )}
                    {field(
                      "address",
                      "Customer-facing address",
                      240,
                      "Street, city and postcode",
                    )}
                    {field(
                      "opening_hours",
                      "Opening hours",
                      240,
                      "Mon–Sat 9 am–7 pm, closed Sundays",
                      2,
                    )}
                    <p className="text-xs text-slate-500">
                      Hours are for customer questions. Manage booking
                      availability in Calendar.
                    </p>
                  </>
                )}
                {section === 1 && (
                  <>
                    {toggle(
                      "ai_enabled",
                      "Automatic replies",
                      draft.ai_enabled
                        ? "Individual chat pauses still apply."
                        : "Messages will still appear in Live Chats for your team to answer.",
                    )}
                    <div className="grid gap-4 sm:grid-cols-2">
                      {options("tone", "Reply style", [
                        "Friendly",
                        "Professional",
                        "Concise",
                        "Enthusiastic",
                      ])}
                      {options("language", "Language", [
                        "Match customer",
                        "English",
                        "Hindi",
                        "Hinglish",
                      ])}
                    </div>
                    {field(
                      "instructions",
                      "Additional instructions",
                      800,
                      "Ask about budget before recommending products.",
                      5,
                    )}
                    <p className="text-xs text-slate-500">
                      Use Test Client to try your saved preferences. Keep
                      private information out of instructions.
                    </p>
                  </>
                )}
                {section === 2 && (
                  <>
                    {property ? (
                      <p>
                        Property enquiries go to your team for a viewing or
                        call. Property orders are disabled.
                      </p>
                    ) : (
                      toggle(
                        "accept_orders",
                        "Accept new AI order requests",
                        "Customers confirm their request first. Your team approves it in Orders. Turning this off leaves existing orders unchanged.",
                      )
                    )}
                    {field(
                      "fulfillment",
                      property
                        ? "Viewing guidance"
                        : "Pickup and delivery instructions",
                      500,
                      property
                        ? "How should customers arrange a visit?"
                        : "Pickup takes 30 minutes. Delivery is available within 5 km.",
                      4,
                    )}
                  </>
                )}
              </fieldset>
            )}
            {section === 3 &&
              (account?.role === "owner" ? (
                <WhatsAppLinkCard />
              ) : (
                <p>Ask the workspace owner to manage WhatsApp.</p>
              ))}
            {section === 4 && (
              <>
                <p className="text-sm">
                  Pending orders trigger reminders after 5 and 15 minutes. Open
                  order alerts to check email availability, enable browser push
                  or turn on sound for this session.
                </p>
                <button
                  className={primary}
                  onClick={() =>
                    window.dispatchEvent(new Event("open-order-alerts"))
                  }
                >
                  Manage order alerts{" "}
                  <ArrowUpRight className="inline" size={16} />
                </button>
              </>
            )}
            {section === 5 && (
              <>
                <p className="break-words text-sm">
                  {account?.email} · {account?.role}
                </p>
                {subscription ? (
                  <>
                    <SubscriptionNotice
                      plan={subscription}
                      connect={() => choose(3)}
                    />
                    {subscription.customer_limit > 0 && (
                      <progress
                        aria-label="Customers used"
                        className="w-full accent-emerald-700"
                        max={subscription.customer_limit}
                        value={subscription.customers_used}
                      />
                    )}
                  </>
                ) : (
                  <p>Plan details unavailable. Reload to retry.</p>
                )}
              </>
            )}
          </div>
          {edit && (section < 3 || dirty) && (
            <footer className="flex flex-wrap items-center gap-3 border-t border-slate-100 p-4 sm:px-7">
              <span
                role="status"
                className={
                  "mr-auto text-sm " +
                  (error ? "text-red-700" : "text-slate-600")
                }
              >
                {error ||
                  (dirty ? "Unsaved changes" : saved ? "Settings saved" : "")}
              </span>
              {dirty && (
                <button
                  disabled={saving}
                  className="text-sm font-medium"
                  onClick={() => {
                    set(original);
                    fail("");
                  }}
                >
                  Discard
                </button>
              )}
              <button
                className={primary}
                disabled={!dirty || saving}
                onClick={save}
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            </footer>
          )}
        </section>
      </div>
    </div>
  );
}
