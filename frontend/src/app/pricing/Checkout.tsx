"use client";

import { useEffect, useRef, useState } from "react";
import { api, type PayUState } from "@/lib/api";
import Link from "next/link";
import { LockKeyhole, X } from "lucide-react";

export function PaymentNotice({state}: {state: PayUState}) {
  const payment = state.payment;
  if (!payment) return null;
  const labels = {
    pending: "Waiting for PayU confirmation. Please don’t pay again. This page checks automatically. You can also return here later.",
    paid: payment.plan === "CHECK" ? "₹1 payment verified. Your subscription is unchanged." : "Payment verified. Your prepaid term was activated.",
    failed: "Payment failed. If money was debited, contact support with this reference before retrying.",
    expired: "This checkout expired. Contact support if you were charged.",
    review: "This payment needs a manual check. Contact support with the reference below before paying again.",
  };
  return <aside role="status" className="mx-auto mb-6 max-w-xl rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left text-sm">
    <strong>{payment.plan === "CHECK" ? "Payment check" : payment.plan} · ₹{(payment.amount / 100).toLocaleString("en-IN")}{payment.plan !== "CHECK" && (payment.months === 12 ? " · Yearly" : " · Monthly")}</strong>
    <p className="my-2">{labels[payment.status]}</p>
    <span className="break-all font-mono text-xs text-slate-600">{payment.txnid}</span>
    <Link href="/dashboard" className="ml-3 inline-block font-semibold text-emerald-800 underline">Dashboard</Link>
  </aside>;
}

type Props = {plan: string; monthlyPrice: string; yearly: boolean; state: PayUState};

export function Checkout({plan, monthlyPrice, yearly, state}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const months = yearly ? 12 : 1;
  const total = Number(monthlyPrice.replaceAll(",", "")) * months;
  const test = state.environment === "test";

  useEffect(() => {
    const reset = () => { setBusy(false); dialog.current?.close(); };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !state.business_id) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const {fields, action} = await api.beginPayment({
        business_id: state.business_id, plan_type: plan.toUpperCase(), months,
        firstname: String(data.get("firstname")).trim(), phone: String(data.get("phone")).trim()
      });
      if (action !== (test ? "https://test.payu.in/_payment" : "https://secure.payu.in/_payment") ||
          fields.amount !== total.toFixed(2) || !/^[a-f0-9]{20}$/.test(fields.txnid)) {
        throw new Error("The payment details changed. Reload the pricing page.");
      }
      // Back navigation must check the open order before another payment.
      window.history.replaceState(null, "", "/pricing?payment=" + fields.txnid);
      const form = document.createElement("form");
      form.method = "POST";
      form.action = action;
      for (const [name, value] of Object.entries(fields)) {
        const input = document.createElement("input");
        Object.assign(input, {name, value, type: "hidden"});
        form.appendChild(input);
      }
      document.body.appendChild(form);
      form.submit();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start payment.");
      setBusy(false);
    }
  }

  return <>
    <button type="button" onClick={() => {setError(""); dialog.current?.showModal();}}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800">
      <LockKeyhole size={16}/> {state.check_only ? "Check live payments · ₹1" : test ? "Test checkout" : "Choose " + plan}
    </button>
    <dialog ref={dialog} aria-labelledby={"checkout-"+plan} onCancel={e => {if (busy) e.preventDefault();}}
      className="m-auto w-[min(92vw,27rem)] rounded-3xl p-6 text-left text-slate-900 shadow-xl backdrop:bg-slate-950/50">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id={"checkout-"+plan} className="text-xl font-bold">{state.check_only ? "Live payment check" : plan + (yearly ? " · 12 months" : " · 1 month")}</h2>
          <button type="button" disabled={busy} aria-label="Close checkout" onClick={() => dialog.current?.close()}><X size={20}/></button>
        </div>
        <div className="rounded-xl bg-emerald-50 p-4">
          <strong className="text-2xl">₹{total.toLocaleString("en-IN")}</strong>
          <p className="mt-1 text-sm">{state.check_only ? "This is a real ₹1 charge. Your trial and subscription will stay unchanged." : "One payment in INR. Renew manually. Payment starts a new term immediately and ends any remaining trial."}</p>
        </div>
        <label className="block text-sm font-medium">First name
          <input required name="firstname" autoComplete="given-name" maxLength={50} pattern="[A-Za-z][A-Za-z .'\-]*" title="Use English letters, spaces, apostrophes, periods or hyphens" className="mt-1 block w-full rounded-xl border border-slate-300 p-3"/>
        </label>
        <label className="block text-sm font-medium">Indian mobile number
          <input required name="phone" type="tel" autoComplete="tel-national" inputMode="numeric" maxLength={10} pattern="[6-9][0-9]{9}" placeholder="10 digits without +91" className="mt-1 block w-full rounded-xl border border-slate-300 p-3"/>
        </label>
        <p className="text-xs text-slate-600">Your name, number and account email will be shared with PayU for checkout.</p>
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        {error && <a className="block text-sm text-emerald-800 underline" href="/pricing">Check latest payment before retrying</a>}
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-emerald-700 p-3 font-semibold text-white disabled:opacity-60">
          {busy ? "Opening PayU…" : test ? "Continue to PayU test mode" : "Continue to PayU"}
        </button>
      </form>
    </dialog>
  </>;
}
