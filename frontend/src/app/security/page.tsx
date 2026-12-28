"use client";

import React from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CtaBanner from "@/components/layout/CtaBanner";
import { Shield, Lock, Server, Key, CheckCircle2 } from "lucide-react";

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 relative flex flex-col justify-between overflow-x-hidden selection:bg-emerald-100 selection:text-emerald-900 font-body">
      {/* Background Pattern */}
      <div className="absolute inset-0 z-0 h-full w-full bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px] opacity-50 pointer-events-none" />
      
      <Header />

      {/* Background Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-emerald-600/5 rounded-full blur-[120px] pointer-events-none z-0" />

      {/* Hero Header */}
      <section className="relative pt-40 pb-16 px-6 md:px-12 max-w-4xl mx-auto w-full text-center z-10">
        <div className="mb-6 inline-flex items-center gap-1.5 border border-emerald-200/50 bg-emerald-50/50 backdrop-blur-sm px-4 py-1.5 rounded-full shadow-sm">
          <Shield className="w-3.5 h-3.5 text-emerald-600" />
          <span className="text-[10px] tracking-[0.2em] text-emerald-700 uppercase font-bold">
            WORKSPACE SECURITY
          </span>
        </div>
        <h1 className="font-display text-4xl md:text-5xl lg:text-6xl tracking-tight text-slate-900 mt-2 mb-6 leading-[1.1] font-extrabold">
          How to protect your workspace.
        </h1>
        <p className="text-base md:text-xl text-slate-500 max-w-2xl mx-auto mb-12 leading-relaxed font-medium">
          Manage who can access your account, review documents before sharing, and check your linked devices regularly.
        </p>
      </section>

      {/* Core Principles Grid */}
      <section className="px-6 md:px-12 max-w-5xl mx-auto w-full z-10 grid grid-cols-1 md:grid-cols-2 gap-6 mb-24">
        
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all">
          <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center mb-6">
            <Lock className="w-6 h-6 text-emerald-600" />
          </div>
          <h3 className="font-display text-xl font-bold text-slate-900 mb-3">Workspace access</h3>
          <p className="text-slate-600 leading-relaxed text-sm">
            Your dashboard uses a signed login token. Sign out on shared computers and use a unique password for your account.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm hover:shadow-md hover:emerald-200 transition-all">
          <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center mb-6">
            <Key className="w-6 h-6 text-emerald-600" />
          </div>
          <h3 className="font-display text-xl font-bold text-slate-900 mb-3">AI processing</h3>
          <p className="text-slate-600 leading-relaxed text-sm">
            The assistant may send customer messages and relevant excerpts from your documents to an AI provider to generate replies. Avoid uploading passwords, payment details or private records.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all">
          <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center mb-6">
            <Server className="w-6 h-6 text-emerald-600" />
          </div>
          <h3 className="font-display text-xl font-bold text-slate-900 mb-3">Service continuity</h3>
          <p className="text-slate-600 leading-relaxed text-sm">
            Keep the original files you upload. If the assistant is unavailable, reply to customers directly from your phone.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all">
          <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center mb-6">
            <Shield className="w-6 h-6 text-emerald-600" />
          </div>
          <h3 className="font-display text-xl font-bold text-slate-900 mb-3">Your WhatsApp Login</h3>
          <p className="text-slate-600 leading-relaxed text-sm">
            Scan the QR code only in your own workspace. Review Linked Devices on your phone and remove sessions you do not recognize.
          </p>
        </div>

      </section>

      {/* Compliance Checklist */}
      <section className="px-6 md:px-12 max-w-3xl mx-auto w-full z-10 mb-32">
        <div className="bg-slate-900 rounded-3xl p-8 md:p-12 text-white">
          <h3 className="font-display text-2xl font-bold mb-8">Workspace checklist</h3>
          <div className="space-y-4">
            {[
              "Review which files the assistant can send to customers.",
              "Check the phone number linked to your workspace.",
              "Remove unused WhatsApp sessions from your phone.",
              "Keep a separate copy of your catalog and source documents."
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-4 border-b border-slate-800 pb-4 last:border-0 last:pb-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-slate-300 font-medium">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner />
      <Footer />
    </div>
  );
}
