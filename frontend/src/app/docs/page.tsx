"use client";

import React, { useState } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { BookOpen, Key, Phone, Database, Terminal, ArrowRight } from "lucide-react";

export default function DocsPage() {
  const [activeSection, setActiveSection] = useState("getting-started");

  const sections = [
    {
      id: "getting-started",
      title: "Getting Started",
      icon: <BookOpen className="w-4 h-4" />,
      content: (
        <div className="space-y-6">
          <h2 className="font-display text-3xl font-bold text-slate-900 tracking-tight">Getting Started</h2>
          <p className="font-body text-base text-slate-600 leading-relaxed font-medium">
            AnytimeLLM connects directly to your WhatsApp Business number to answer customer questions, verify product availability, and take orders automatically.
          </p>
          <p className="font-body text-base text-slate-600 leading-relaxed font-medium">
            To set up your workspace, you need to configure your catalog and connect your phone number. You can be fully operational in less than three minutes.
          </p>
          
          <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl space-y-3">
            <h4 className="font-display text-sm font-bold text-slate-800 tracking-tight">Core requirements before starting:</h4>
            <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600 font-medium leading-relaxed">
              <li>A phone with WhatsApp or WhatsApp Business, signed in to your business number.</li>
              <li>Your inventory list or menu in CSV, PDF, or text format.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: "connecting-whatsapp",
      title: "Connecting WhatsApp",
      icon: <Phone className="w-4 h-4" />,
      content: (
        <div className="space-y-6">
          <h2 className="font-display text-3xl font-bold text-slate-900 tracking-tight">Connecting WhatsApp</h2>
          <p className="font-body text-base text-slate-600 leading-relaxed font-medium">
            Use Meta’s official Cloud API and keep your existing WhatsApp Business app on an eligible number.
          </p>
          
          <h3 className="font-display text-xl font-bold text-slate-800 mt-6 tracking-tight">Connect your number</h3>
          <ol className="list-decimal pl-5 space-y-4 text-sm text-slate-600 font-medium leading-relaxed">
            <li>
              Open Settings in AnytimeLLM and select <strong>Connect with Meta</strong>.
            </li>
            <li>
              Select the business portfolio and WhatsApp Business number you manage.
            </li>
            <li>
              Confirm on your phone and wait for WhatsApp connected. Send a message from another number to check delivery.
            </li>
          </ol>

          <div className="bg-amber-50 border border-amber-200 p-6 rounded-2xl text-amber-900 text-sm font-medium leading-relaxed">
            Use a business number. New direct messages can be stored and answered automatically, including personal messages.
          </div>

          <h3 className="font-display text-xl font-bold text-slate-800 mt-6 tracking-tight">Managing conversations</h3>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600 font-medium leading-relaxed">
            <li>Reply from your phone and the AI stays out of that chat for an hour. Reply from Live Chats and it stays out until you resume it.</li>
            <li>The AI can&apos;t read voice messages or photos without a caption. They appear in Live Chats for you to answer.</li>
            <li>To stop new replies, disconnect WhatsApp from Settings.</li>
          </ul>
        </div>
      ),
    },
    {
      id: "knowledge-base",
      title: "Knowledge & Catalog Sync",
      icon: <Database className="w-4 h-4" />,
      content: (
        <div className="space-y-6">
          <h2 className="font-display text-3xl font-bold text-slate-900 tracking-tight">Knowledge & Catalog Sync</h2>
          <p className="font-body text-base text-slate-600 leading-relaxed font-medium">
            Your assistant reads and answers based on your catalog and knowledge base. This ensures it never makes up prices or policies.
          </p>

          <h3 className="font-display text-xl font-bold text-slate-800 mt-6 tracking-tight">Uploading catalogs:</h3>
          <p className="font-body text-sm text-slate-600 leading-relaxed font-medium">
            Format your products using CSV format with headers for <code>name</code>, <code>price</code>, <code>category</code>, and <code>description</code>. Upload the file in the Catalog tab to update your assistant instantly.
          </p>

          <h3 className="font-display text-xl font-bold text-slate-800 mt-6 tracking-tight">Business rules ingestion:</h3>
          <p className="font-body text-sm text-slate-600 leading-relaxed font-medium">
            For returns, delivery timings, and general questions, paste your text guidelines directly into the Knowledge Ingestion portal. AnytimeLLM formats this into vector namespaces to reference during customer chats.
          </p>
        </div>
      ),
    },
    {
      id: "api-integration",
      title: "API Reference",
      icon: <Terminal className="w-4 h-4" />,
      content: (
        <div className="space-y-6">
          <h2 className="font-display text-3xl font-bold text-slate-900 tracking-tight">API Reference</h2>
          <p className="font-body text-base text-slate-600 leading-relaxed font-medium">
            Query catalogs, ingest documents, and trigger message flows programmatically.
          </p>

          <div className="space-y-4">
            <h4 className="font-mono text-xs font-bold text-slate-700 uppercase tracking-widest">1. Create a workspace item</h4>
            <div className="bg-slate-900 text-slate-200 p-4 rounded-xl font-mono text-xs overflow-x-auto shadow-sm">
              <pre>{`POST /api/businesses/{business_id}/catalog
Headers:
  Authorization: Bearer <your-api-token>
  Content-Type: application/json

Body:
{
  "name": "Linen Shirt",
  "price": 1499.0,
  "category": "Apparel",
  "description": "Premium large blue linen shirt"
}`}</pre>
            </div>
          </div>

          <div className="space-y-4 mt-8">
            <h4 className="font-mono text-xs font-bold text-slate-700 uppercase tracking-widest">2. Ingest document via url</h4>
            <div className="bg-slate-900 text-slate-200 p-4 rounded-xl font-mono text-xs overflow-x-auto shadow-sm">
              <pre>{`POST /api/ingest/url
Authorization: Bearer <your-access-token>
Content-Type: application/x-www-form-urlencoded

business_id=<workspace-uuid>&url=https%3A%2F%2Fyoursite.com%2Fshipping-policy`}</pre>
            </div>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 relative flex flex-col justify-between overflow-x-hidden selection:bg-emerald-500/20 font-body">
      {/* Background Pattern */}
      <div className="absolute inset-0 z-0 h-full w-full bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />

      <Header />

      <div className="max-w-7xl mx-auto w-full px-6 md:px-12 py-8 md:py-10 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1">
        {/* Sidebar navigation */}
        <aside className="lg:col-span-3">
          <div className="sticky top-24 space-y-1">
            <div className="px-4 py-3 mb-4">
              <h1 className="font-display text-xs font-bold text-slate-400 uppercase tracking-widest">Documentation</h1>
            </div>
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold transition-all rounded-xl cursor-pointer ${
                  activeSection === section.id
                    ? "bg-white border border-slate-200 text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <span className={activeSection === section.id ? "text-violet-600" : "text-slate-400"}>
                  {section.icon}
                </span>
                {section.title}
              </button>
            ))}
          </div>
        </aside>

        {/* Content Panel */}
        <main className="lg:col-span-9 bg-white border border-slate-200 shadow-xl shadow-slate-100/50 p-6 md:p-8 rounded-3xl min-h-[500px]">
          {sections.find((s) => s.id === activeSection)?.content}
        </main>
      </div>

      <Footer />
    </div>
  );
}
