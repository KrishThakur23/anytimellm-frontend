"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Users,
  ShoppingBag,
  Target,
  Megaphone,
  Plus,
  Zap,
} from "lucide-react";
import {
  customers,
  type Opportunity,
  type CampaignDraft,
  type SavedCampaign,
} from "@/lib/api";
import { card, field, primaryButton, quietButton } from "@/components/ui/forms";
import Notice from "@/components/ui/Notice";
import LeadsTab from "./LeadsTab";

const tabs = [
  "Overview",
  "Leads",
  "All customers",
  "Campaigns",
  "Automations",
] as const;
type Tab = (typeof tabs)[number];
const segments: Record<string, string> = {
  all: "All customers",
  open: "Open leads",
  lost: "Lost leads without purchases",
  buyers: "Confirmed buyers",
  repeat: "Repeat buyers",
  recovery: "Open 3+ days without a purchase",
  inactive: "Last purchase 60+ days ago",
};
const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Could not complete this action.";

function useData<T>(load: () => Promise<T>, key: string, interval = 0) {
  const [state, set] = useState<{ key: string; data?: T; error?: string }>();
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const data = await load();
        if (!cancelled) set({ key, data });
      } catch (e) {
        if (!cancelled) set({ key, error: errorText(e) });
      }
      if (!cancelled && interval) timer = setTimeout(refresh, interval);
    }
    timer = setTimeout(refresh, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // The key includes every input used by this request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, interval]);
  return state?.key === key ? state : { key };
}

export function Opportunities({
  open,
}: {
  open: (action: Opportunity) => void;
}) {
  const { data, error } = useData(
    customers.opportunities,
    "opportunities",
    60000,
  );
  if (error) return <Notice error={error} />;
  if (!data)
    return (
      <p role="status" className="text-sm text-slate-500">
        Checking follow-ups…
      </p>
    );
  const { due, amount, valued, people, replies, buyers, groups } = data;
  const actions = [];
  if (due)
    actions.push({
      key: "due" as const,
      icon: Target,
      title: due + " lead" + (due === 1 ? "" : "s") + " due for follow-up",
      detail: valued
        ? "₹" +
          amount.toLocaleString("en-IN") +
          " estimated across " +
          valued +
          " with a budget"
        : "Review enquiries due today or overdue.",
      button: "Review leads",
    });
  for (const key of ["recovery", "inactive"] as const) {
    const group = groups[key];
    if (!group?.eligible) continue;
    const count = group.eligible;
    actions.push({
      key,
      icon: key === "inactive" ? ShoppingBag : Megaphone,
      title:
        key === "inactive"
          ? "Bring back " + count + " past buyer" + (count === 1 ? "" : "s")
          : "Follow up with " +
            count +
            " potential buyer" +
            (count === 1 ? "" : "s"),
      detail:
        (key === "inactive"
          ? "Last purchase at least 60 days ago"
          : "Open for 3+ days without a purchase") + " · Opted in to offers",
      button: key === "inactive" ? "Create offer" : "Draft follow-up",
    });
  }
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm">
      <header className="flex items-center gap-2 px-5 py-4">
        <Zap className="size-4 text-emerald-700" />
        <h2 className="font-semibold">Sales opportunities</h2>
      </header>
      {actions.map(({ key, icon: Icon, title, detail, button }) => (
        <button
          key={key}
          onClick={() => open(key)}
          className="flex w-full flex-wrap items-center gap-3 border-t border-slate-100 px-5 py-4 text-left hover:bg-emerald-50/50"
        >
          <Icon className="size-5 text-emerald-700" />
          <span className="min-w-40 flex-1">
            <strong className="block text-sm">{title}</strong>
            <span className="text-xs text-slate-600">{detail}</span>
          </span>
          <span className="flex items-center gap-1 text-sm font-semibold text-emerald-800">
            {button}
            <ArrowUpRight size={15} />
          </span>
        </button>
      ))}
      {!actions.length && (
        <div className="px-5 pb-4 text-sm text-slate-600">
          No follow-ups due. Quote and callback requests appear here
          automatically.
        </div>
      )}
      {Object.values(groups).some((g) => g.matched && !g.eligible) && (
        <p className="px-5 pb-4 text-xs text-slate-600">
          Some groups have no subscribers. Customers can send JOIN OFFERS on
          WhatsApp to opt in.
        </p>
      )}
      <div className="bg-slate-50 px-5 py-3 text-xs leading-5 text-slate-600">
        Last 30 days · {people} people with enquiries · {replies} messaged again
        on WhatsApp · {buyers} later purchased{" "}
        {people > 0 && "(" + Math.round((100 * buyers) / people) + "%)"}
      </div>
    </section>
  );
}

function suggestion(key: Opportunity, business: string): CampaignDraft | null {
  if (key !== "recovery" && key !== "inactive") return null;
  const back = key === "inactive";
  return {
    segment: key,
    automatic: false,
    enabled: true,
    interest: "",
    name: back ? "Welcome back" : "Enquiry follow-up",
    message:
      "Hi, it's " +
      business +
      "! " +
      (back
        ? "We’d love to see you again. Would you like to hear what’s new?"
        : "Are you still interested in your recent enquiry? Reply here and we’ll help you choose the right option."),
  };
}
export default function CustomersTab({
  initial,
  business,
}: {
  initial: Opportunity;
  business: string;
}) {
  const [action, setAction] = useState(initial);
  const target = (a: Opportunity): Tab =>
    a === "overview" ? "Overview" : a === "due" ? "Leads" : "Campaigns";
  const [tab, setTab] = useState<Tab>(target(initial));
  function go(t: Tab) {
    setAction("overview");
    setTab(t);
  }
  function open(a: Opportunity) {
    setAction(a);
    setTab(target(a));
  }
  const [filter, setFilter] = useState("all");
  function directory(value: string) {
    setFilter(value);
    go("All customers");
  }
  return (
    <div className="space-y-5 text-left text-slate-900">
      <header>
        <h1 className="font-display text-2xl font-bold">Customers</h1>
        <p className="mt-1 text-sm text-slate-600">
          Track enquiries, purchases and permission to send WhatsApp offers.
        </p>
      </header>
      <nav
        aria-label="Customers"
        className="flex flex-wrap gap-1 border-b border-slate-200 pb-2"
      >
        {tabs.map((t) => (
          <button
            key={t}
            aria-current={t === tab ? "page" : undefined}
            className={
              "rounded-lg px-3 py-2 text-sm font-semibold " +
              (t === tab
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100")
            }
            onClick={() => (t === "All customers" ? directory("all") : go(t))}
          >
            {t}
          </button>
        ))}
      </nav>
      {tab === "Overview" ? (
        <>
          <Opportunities open={open} />
          <Overview directory={directory} go={go} />
        </>
      ) : tab === "Leads" ? (
        <LeadsTab due={action === "due"} />
      ) : tab === "All customers" ? (
        <Directory key={filter} initial={filter} />
      ) : (
        <Campaigns
          initial={suggestion(action, business)}
          key={tab}
          automatic={tab === "Automations"}
        />
      )}
    </div>
  );
}
function Overview({
  directory,
  go,
}: {
  directory: (s: string) => void;
  go: (t: Tab) => void;
}) {
  const { data, error } = useData(customers.overview, "summary", 30000);
  if (error) return <Notice error={error} />;
  const stats = [
    ["All customers", data?.total, Users, () => directory("all")],
    ["Open leads", data?.open, Target, () => go("Leads")],
    ["Confirmed buyers", data?.buyers, ShoppingBag, () => directory("buyers")],
    [
      "Subscribed numbers",
      data?.subscribers,
      Megaphone,
      () => directory("opted"),
    ],
  ] as const;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(([title, count, Icon, open]) => (
          <button
            key={title}
            className={card + " text-left hover:border-emerald-500"}
            onClick={open}
          >
            <div className="flex items-center justify-between">
              <Icon className="size-5 text-emerald-700" />
              <ArrowUpRight className="size-4 text-slate-400" />
            </div>
            <div className="mt-4 text-3xl font-bold">{count ?? "…"}</div>
            <span className="text-sm text-slate-600">{title}</span>
          </button>
        ))}
      </div>
      <section className={card}>
        <h2 className="font-semibold">Customer groups</h2>
        {["recovery", "repeat", "inactive"].map((s) => (
          <button
            key={s}
            onClick={() => directory(s)}
            className="mt-2 flex w-full items-center justify-between gap-2 border-t border-slate-100 pt-3 text-left text-sm hover:text-emerald-700"
          >
            {segments[s]}
            <ArrowUpRight className="size-4" />
          </button>
        ))}
      </section>
      <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-950">
        <h2 className="font-semibold">Collect WhatsApp subscriptions</h2>
        <p className="mt-2">
          Share this invitation at checkout or in a customer conversation.
        </p>
        <blockquote className="mt-3 border-l-2 border-emerald-500 pl-3">
          Want occasional offers from us on WhatsApp? Reply <b>JOIN OFFERS</b>{" "}
          to subscribe. Reply <b>STOP</b> anytime to unsubscribe.
        </blockquote>
      </section>
    </>
  );
}
function Directory({ initial }: { initial: string }) {
  const [q, search] = useState(""),
    [group, choose] = useState(initial),
    [page, setPage] = useState(1),
    [rev, reload] = useState(0);
  const [error, fail] = useState(""),
    [busy, lock] = useState(false);
  const { data, error: loadError } = useData(
    () =>
      customers.list({
        q,
        segment: group === "opted" ? "all" : group,
        opted: String(group === "opted"),
        page: String(page),
      }),
    JSON.stringify([q, group, page, rev]),
    30000,
  );
  async function remove(id: string) {
    if (!confirm("Unsubscribe this number from all WhatsApp offers?")) return;
    lock(true);
    fail("");
    try {
      await customers.unsubscribe(id);
      reload((v) => v + 1);
      setPage(1);
    } catch (e) {
      fail(errorText(e));
    } finally {
      lock(false);
    }
  }
  return (
    <section className={card}>
      <div className="flex flex-wrap gap-3">
        <input
          className={field + " min-w-0 flex-1"}
          aria-label="Search customers"
          placeholder="Search name or phone"
          maxLength={100}
          value={q}
          onChange={(e) => {
            search(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="Customer group"
          className={field + " max-w-full"}
          value={group}
          onChange={(e) => {
            choose(e.target.value);
            setPage(1);
          }}
        >
          {Object.entries({ ...segments, opted: "Subscribed numbers" }).map(
            ([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ),
          )}
        </select>
      </div>
      <Notice error={error || loadError} />
      {!data && !loadError && <p className="py-5">Loading customers…</p>}
      {data && (
        <>
          <p className="my-4 text-sm text-slate-500">{data.total} customers</p>
          {!data.items.length && (
            <p className="py-6 text-center text-slate-500">
              No customers in this group.
            </p>
          )}
          {data.items.map((c) => (
            <details
              key={c.id}
              className="border-t border-slate-100 py-4 text-sm"
            >
              <summary className="cursor-pointer">
                <span className="font-semibold">
                  {c.name || c.phone || "Unnamed customer"}
                </span>{" "}
                <span className="text-slate-500">
                  {" "}
                  · {c.orders} confirmed orders
                </span>
                <span
                  className={
                    "ml-2 inline-block rounded-full px-2 py-1 text-xs " +
                    (c.allowed
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-slate-100 text-slate-600")
                  }
                >
                  {c.allowed
                    ? "Subscribed"
                    : c.allowed === false
                      ? "Unsubscribed"
                      : "No consent"}
                </span>
              </summary>
              <div className="mt-3 space-y-2 break-words rounded-lg bg-slate-50 p-3">
                <p>{c.phone || "No phone number"}</p>
                {c.interest && (
                  <p>
                    Latest lead · {c.interest} ({c.stage})
                  </p>
                )}
                {c.recorded && (
                  <p>
                    {c.source} · {new Date(c.recorded).toLocaleString()}
                  </p>
                )}
                {c.allowed && data.manage && (
                  <button
                    disabled={busy}
                    className={quietButton}
                    onClick={() => remove(c.id)}
                  >
                    Unsubscribe
                  </button>
                )}
              </div>
            </details>
          ))}
          <div className="mt-3 flex justify-between">
            <button
              className={quietButton}
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <button
              className={quietButton}
              disabled={page * 20 >= data.total}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </section>
  );
}
function Audience({
  draft,
  live = false,
}: {
  draft: CampaignDraft;
  live?: boolean;
}) {
  const { data, error } = useData(
    () => customers.audience(draft.segment, draft.interest),
    JSON.stringify([draft.segment, draft.interest]),
    live ? 60000 : 0,
  );
  if (error) return <Notice error={error} />;
  if (!data) return <p className="text-sm">Checking audience…</p>;
  return (
    <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
      <b>{data.eligible} subscribed numbers</b> · {data.matched} matching
      customer records
      {!live && (
        <p className="mt-1">
          {data.sample.length
            ? "Sample ending in " +
              data.sample.map((n) => "••" + n.slice(-4)).join(", ")
            : "Only customers who opt in can receive promotions."}
        </p>
      )}
    </div>
  );
}
function Campaigns({
  automatic,
  initial,
}: {
  automatic: boolean;
  initial: CampaignDraft | null;
}) {
  const [rev, reload] = useState(0),
    [busy, lock] = useState(false),
    [error, fail] = useState(""),
    [done, notify] = useState("");
  const { data, error: loadError } = useData(customers.campaigns, String(rev));
  const [draft, edit] = useState<CampaignDraft | null>(initial),
    [id, select] = useState<string>();
  function start(row?: SavedCampaign) {
    fail("");
    notify("");
    select(row?.id);
    edit(
      row
        ? {
            name: row.name,
            message: row.message,
            interest: row.interest,
            segment: row.segment,
            automatic,
            enabled: row.enabled,
          }
        : {
            name: "",
            message: "",
            interest: "",
            segment: automatic ? "recovery" : "all",
            automatic,
            enabled: true,
          },
    );
  }
  async function action(task: () => Promise<unknown>, success: string) {
    lock(true);
    fail("");
    notify("");
    try {
      await task();
      edit(null);
      reload((v) => v + 1);
      notify(success);
    } catch (e) {
      fail(errorText(e));
    } finally {
      lock(false);
    }
  }
  const rows = data?.filter((c) => c.automatic === automatic);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">
            {automatic ? "Automatic audiences" : "Campaign drafts"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {automatic
              ? "Active rules refresh every minute while this page is open."
              : "Prepare a WhatsApp offer and check who qualifies."}{" "}
            Review only. No messages will be sent.
          </p>
        </div>
        {!draft && data && (
          <button className={primaryButton} onClick={() => start()}>
            <Plus size={16} />
            {automatic ? "New rule" : "New campaign"}
          </button>
        )}
      </div>
      <Notice error={error || loadError} done={done} />
      {draft ? (
        <form
          className={card + " grid gap-5 lg:grid-cols-2"}
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy)
              action(
                () => customers.save(draft, id),
                automatic
                  ? "Audience rule saved."
                  : "Campaign saved as a draft.",
              );
          }}
        >
          <fieldset
            disabled={busy}
            className="min-w-0 space-y-4 text-sm font-medium"
          >
            <label className="block">
              Name
              <input
                required
                maxLength={100}
                className={field + " mt-1 w-full"}
                placeholder="Weekend offer"
                value={draft.name}
                onChange={(e) => edit({ ...draft, name: e.target.value })}
              />
            </label>
            <label className="block">
              Customer group
              <select
                className={field + " mt-1 w-full"}
                value={draft.segment}
                onChange={(e) => edit({ ...draft, segment: e.target.value })}
              >
                {Object.entries(segments).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              Lead interest (optional)
              <input
                maxLength={100}
                className={field + " mt-1 w-full"}
                placeholder="e.g. gym membership"
                value={draft.interest}
                onChange={(e) => edit({ ...draft, interest: e.target.value })}
              />
            </label>
            <label className="block">
              Offer message
              <textarea
                required
                maxLength={1024}
                rows={5}
                className={field + " mt-1 w-full"}
                placeholder="Write your offer…"
                value={draft.message}
                onChange={(e) => edit({ ...draft, message: e.target.value })}
              />
            </label>
            {automatic && (
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(e) =>
                    edit({ ...draft, enabled: e.target.checked })
                  }
                />
                Refresh audience automatically
              </label>
            )}
            <div className="flex gap-2">
              <button
                className={primaryButton}
                disabled={!draft.name.trim() || !draft.message.trim()}
              >
                {busy ? "Saving…" : automatic ? "Save rule" : "Save draft"}
              </button>
              <button
                className={quietButton}
                type="button"
                onClick={() => {
                  edit(null);
                  fail("");
                }}
              >
                Cancel
              </button>
            </div>
          </fieldset>
          <div className="min-w-0 space-y-4">
            <h3 className="font-semibold">WhatsApp preview</h3>
            <div className="rounded-xl bg-[#efeae2] p-5">
              <div className="ml-auto w-fit max-w-full whitespace-pre-wrap break-words rounded-lg rounded-tr-none bg-[#d9fdd3] p-3 text-sm shadow-sm">
                {draft.message || "Your offer will appear here."}
                <p className="mt-3 text-xs text-slate-600">
                  Reply STOP to unsubscribe.
                </p>
              </div>
            </div>
            <Audience draft={draft} />
          </div>
        </form>
      ) : (
        <>
          {rows?.length === 0 && (
            <div className={card + " py-12 text-center"}>
              {automatic ? (
                <Zap className="mx-auto text-emerald-600" />
              ) : (
                <Megaphone className="mx-auto text-emerald-600" />
              )}
              <p className="mt-3 font-semibold">
                {automatic ? "Build your first audience" : "No drafts yet"}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {automatic
                  ? "Start with leads that have been open for three days without a purchase."
                  : "Choose a customer group and preview your first offer."}
              </p>
            </div>
          )}
          {rows?.map((row) => (
            <article key={row.id} className={card + " space-y-3 break-words"}>
              <h3 className="font-semibold">{row.name}</h3>
              <p className="text-sm text-slate-600">
                {segments[row.segment]}
                {row.interest && " · " + row.interest}
              </p>
              <p className="line-clamp-2 text-sm">{row.message}</p>
              {automatic && row.enabled && <Audience draft={row} live />}
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={busy}
                  className={quietButton}
                  onClick={() => start(row)}
                >
                  Review & edit
                </button>
                {automatic && (
                  <button
                    className={quietButton}
                    disabled={busy}
                    onClick={() =>
                      action(
                        () =>
                          customers.save(
                            {
                              name: row.name,
                              message: row.message,
                              interest: row.interest,
                              segment: row.segment,
                              automatic,
                              enabled: !row.enabled,
                            },
                            row.id,
                          ),
                        "Rule updated.",
                      )
                    }
                  >
                    {row.enabled ? "Pause" : "Resume"}
                  </button>
                )}
                <button
                  className={quietButton + " text-red-700"}
                  disabled={busy}
                  onClick={() => {
                    if (confirm("Delete " + row.name + "?"))
                      action(() => customers.remove(row.id), "Deleted.");
                  }}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </>
      )}
    </div>
  );
}
