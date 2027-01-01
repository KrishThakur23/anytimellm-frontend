"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import { api, type Business } from "@/lib/api";
import WhatsAppLinkCard from "@/components/integrations/WhatsAppLinkCard";

interface Props {
  activeBusiness: Business;
  onComplete: (business: Business) => void;
}

const industries = [
  "Retail",
  "Restaurant",
  "Salon",
  "Grocery",
  "Clothing",
  "Jewellery",
  "Real estate",
  "General (others)",
];
const field =
  "mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-normal focus:border-violet-600 focus:ring-2 focus:ring-violet-100";
const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 font-semibold text-white hover:bg-violet-800 disabled:opacity-60";

export default function OnboardingWizard({
  activeBusiness: business,
  onComplete,
}: Props) {
  const [connect, setConnect] = useState(
    business.onboarding_status === "whatsapp",
  );
  const [name, setName] = useState(business.name || "");
  const [industry, setIndustry] = useState(business.business_type || "");
  const [file, setFile] = useState<File | null>(null);
  const [uploaded, setUploaded] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function save(finish: boolean) {
    if (busy) return;
    setError("");
    if (!name.trim()) return setError("Enter a business name to continue.");
    try {
      if (file) {
        setBusy("Processing document…");
        const doc = await api.uploadFile(
          business.id,
          file,
          name.trim(),
          industry || "General (others)",
        );
        if (doc.status !== "completed")
          throw new Error(
            "Couldn’t process this document. Try another file or remove it to continue.",
          );
        // If saving the profile fails, retry only the settings request.
        setUploaded(file.name);
        setFile(null);
      }
      setBusy("Saving…");
      const saved = await api.updateBusinessSettings(business.id, {
        name: name.trim(),
        business_type: industry || null,
        onboarding_status: finish ? "completed" : "whatsapp",
      });
      if (finish) onComplete(saved);
      else {
        setConnect(true);
        window.scrollTo(0, 0);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn’t save your setup. Please try again.",
      );
    } finally {
      setBusy("");
    }
  }

  return (
    <main className="min-h-dvh bg-slate-50 px-4 py-6 text-slate-900 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <header className="mb-6 flex items-center justify-between">
          <span className="text-xl font-extrabold tracking-tight">
            Anytime<span className="text-violet-700">LLM</span>
          </span>
          <span className="text-sm text-slate-600">
            Step {connect ? 2 : 1} of 2
          </span>
        </header>
        <ol className="mb-5 grid grid-cols-2 gap-3 text-sm font-medium">
          {["Business details", "WhatsApp"].map((title, i) => (
            <li
              key={title}
              aria-current={Number(connect) === i ? "step" : undefined}
              className={
                i === 0 || connect ? "text-violet-700" : "text-slate-500"
              }
            >
              <div
                className={`mb-2 h-1 rounded-full ${i === 0 || connect ? "bg-violet-600" : "bg-slate-200"}`}
              />
              {connect && !i && <Check className="mr-1 inline size-4" />}
              {title}
            </li>
          ))}
        </ol>
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-9">
          <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
            {connect ? "Connect WhatsApp" : "Set up your workspace"}
          </h1>
          {connect ? (
            <>
              <p className="mb-6 mt-2 break-words text-sm leading-6 text-slate-600">
                Details saved for <strong>{name.trim()}</strong>. Link a number
                now or open the dashboard and connect later from Settings.
              </p>
              <WhatsAppLinkCard />
            </>
          ) : (
            <form
              id="profile"
              onSubmit={(e) => {
                e.preventDefault();
                void save(false);
              }}
            >
              <p className="mb-6 mt-2 text-sm leading-6 text-slate-600">
                Only your business name is required. You can edit these details
                later.
              </p>
              <fieldset
                disabled={!!busy}
                className="min-w-0 space-y-5 text-sm font-semibold"
              >
                <label className="block">
                  Business name
                  <input
                    required
                    autoComplete="organization"
                    maxLength={255}
                    className={field}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label className="block">
                  Industry{" "}
                  <span className="font-normal text-slate-500">(optional)</span>
                  <select
                    className={field}
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                  >
                    <option value="">Select an industry</option>
                    {industry && !industries.includes(industry) && (
                      <option>{industry}</option>
                    )}
                    {industries.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <div>
                  Business document{" "}
                  <span className="font-normal text-slate-500">(optional)</span>
                  <p className="mb-3 mt-1 font-normal leading-5 text-slate-600">
                    Give your assistant a menu, price list or FAQ to answer
                    customer questions.
                  </p>
                  {uploaded || file ? (
                    <div className="flex items-center gap-3 rounded-xl bg-violet-50 p-3 text-violet-900">
                      <span className="min-w-0 flex-1 break-all">
                        {uploaded ? "Added: " + uploaded : file?.name}
                      </span>
                      {file && (
                        <button
                          type="button"
                          aria-label="Remove file"
                          className="p-2"
                          onClick={() => {
                            setFile(null);
                            setError("");
                          }}
                        >
                          <X size={18} />
                        </button>
                      )}
                    </div>
                  ) : (
                    <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed border-violet-300 bg-violet-50/50 p-5 text-violet-700 hover:bg-violet-50 focus-within:ring-2">
                      <UploadCloud size={22} /> Choose a file
                      <span className="text-xs font-normal text-slate-600">
                        PDF, DOCX, TXT or CSV · Up to 24 MB
                      </span>
                      <input
                        className="sr-only"
                        type="file"
                        accept=".pdf,.csv,.txt,.docx"
                        onChange={(e) => {
                          const picked = e.target.files?.[0];
                          e.target.value = "";
                          if (!picked) return;
                          if (!/\.(pdf|csv|txt|docx)$/i.test(picked.name))
                            return setError(
                              "Choose a PDF, DOCX, TXT or CSV file.",
                            );
                          if (
                            picked.size === 0 ||
                            picked.size > 24 * 1024 * 1024
                          )
                            return setError(
                              "Choose a non-empty file up to 24 MB.",
                            );
                          setError("");
                          setFile(picked);
                        }}
                      />
                    </label>
                  )}
                </div>
              </fieldset>
            </form>
          )}
          {error && (
            <p
              role="alert"
              className="mt-4 break-words rounded-xl bg-red-50 p-3 text-sm text-red-800"
            >
              {error}
            </p>
          )}
          <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 text-sm sm:flex-row-reverse sm:items-center sm:justify-between">
            <button
              disabled={!!busy}
              className={primary}
              type={connect ? "button" : "submit"}
              form={connect ? undefined : "profile"}
              onClick={connect ? () => save(true) : undefined}
            >
              {busy ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  {busy}
                </>
              ) : (
                <>
                  {connect ? "Open dashboard" : "Continue to WhatsApp"}
                  <ArrowRight size={17} />
                </>
              )}
            </button>
            {connect ? (
              <button
                disabled={!!busy}
                className="inline-flex items-center justify-center gap-2 py-3 text-slate-600"
                onClick={() => {
                  setConnect(false);
                  setError("");
                }}
              >
                <ArrowLeft size={16} />
                Back
              </button>
            ) : (
              <button
                disabled={!!busy}
                className="py-3 font-medium text-violet-700"
                onClick={() => save(true)}
              >
                {file ? "Save and open dashboard" : "Skip to dashboard"}
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
