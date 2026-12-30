import Link from "next/link";

export type Subscription = {
  plan_type: string;
  status: string;
  reason?: string;
  can_use_bot: boolean;
  subscription_end_date?: string;
  grace_end?: string;
  customers_used: number;
  customer_limit: number;
};

export default function SubscriptionNotice({plan, connect}: {plan: Subscription; connect: () => void}) {
  if (typeof plan.can_use_bot !== "boolean") return null;
  const trial = plan.status === "trialing";
  const waiting = plan.reason === "awaiting_verification";
  const setup = trial && plan.reason === "signup_trial";
  const reconnect = trial && !plan.can_use_bot && !setup && plan.reason !== "trial_used";
  const full = plan.customer_limit >= 0 && plan.customers_used >= plan.customer_limit;
  const date = plan.grace_end || plan.subscription_end_date;
  const deadline = date && new Date(date).toLocaleString(undefined, {dateStyle: "medium", timeStyle: "short"});
  let title = plan.plan_type + " plan";
  let text = deadline ? `Your plan ends on ${deadline}. Renew manually to keep AI replies active.` : "";
  if (setup) {
    title = "Your 15-day trial is running";
    text = `Connect an eligible WhatsApp Business number to enable AI replies. Your trial ends on ${deadline}.`;
  } else if (waiting) {
    title = "Start your 15-day trial";
    text = "Connect an eligible WhatsApp Business number through Meta. One trial per verified number. No payment details required.";
  } else if (reconnect) {
    title = "Reconnect your trial number";
    text = `Connect the original WhatsApp number to resume AI replies. Your trial ends on ${deadline}.`;
  } else if (!plan.can_use_bot) {
    title = plan.reason === "trial_used" ? "This number has already used its trial" :
      plan.reason === "expired_trial" ? "Your trial has ended" : "AI replies are paused";
    text = "Choose a plan to enable AI replies for this workspace.";
  } else if (plan.status === "past_due") {
    title = "Payment failed";
    text = `Your 24-hour grace period ends on ${deadline}. Choose a plan to retry your payment.`;
  } else if (trial) {
    title = "15-day trial";
    text = `AI replies are available until ${deadline}. Choose a plan by then to keep your workspace open.`;
  }
  const attention = !plan.can_use_bot || full || plan.status === "past_due";
  return <section className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${attention && !waiting ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}>
    <div className="min-w-0 flex-1 basis-64">
      <h2 className="font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-700">{text}</p>
      {plan.can_use_bot && <p className="mt-2 text-xs font-medium text-slate-700">
        {plan.customers_used}{plan.customer_limit >= 0 ? ` of ${plan.customer_limit}` : ""} customers this cycle
        {full && " · Only customers already counted can receive AI replies until renewal."}
      </p>}
    </div>
    <div className="flex flex-wrap gap-2">
    {(setup || waiting || reconnect) &&
      <button onClick={connect} className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white">Connect WhatsApp</button>}
      <Link href="/pricing" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">{plan.status === "past_due" ? "Retry payment" : plan.status === "expired" ? "Renew plan" : "View plans"}</Link>
    </div>
  </section>;
}
