"use client";

import React, { useState } from "react";
import { FileText, Send, Loader2, Download, Plus, Terminal, X, Bot } from "lucide-react";
import { BACKEND_URL } from "@/lib/api";
import type { ChatMessage } from "@/lib/api";

interface PlaygroundTabProps {
  onReset: () => void;
  chatInput: string;
  setChatInput: (val: string) => void;
  chatMessages: ChatMessage[];
  sendingChat: boolean;
  agentLogs: string[];
  chatEndRef: React.RefObject<HTMLDivElement | null>;
  handleSendMessage: (e: React.FormEvent) => void;
}

export default function PlaygroundTab({
  onReset,
  chatInput,
  setChatInput,
  chatMessages,
  sendingChat,
  agentLogs,
  chatEndRef,
  handleSendMessage,
}: PlaygroundTabProps) {
  const [showLogs, setShowLogs] = useState(false);

  function saveTranscript() {
    const text = chatMessages.map(m => m.sender + ": " + m.content).join("\n\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "chat.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="flex h-full min-h-0 flex-col bg-white text-left">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-7 sm:py-4">
        <h1 className="font-display text-xl font-bold tracking-tight">Test your assistant</h1>
        <div className="flex items-center gap-2 text-sm font-medium">
          <button title="Save transcript" aria-label="Save transcript" disabled={!chatMessages.length} onClick={saveTranscript}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><Download size={17} /></button>
          <button aria-expanded={showLogs} onClick={() => setShowLogs(!showLogs)}
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 hover:bg-slate-50">
            <Terminal size={16} /> Activity
          </button>
          <button disabled={sendingChat} onClick={onReset}
            className="flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-white hover:bg-emerald-800 disabled:opacity-50">
            <Plus size={16} /> New chat
          </button>
        </div>
      </header>
      <div className="relative flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <div role="log" aria-label="Test conversation" className="min-h-0 flex-1 overflow-y-auto bg-slate-50 px-4 py-6 sm:px-8">
            <div className="mx-auto max-w-3xl space-y-5">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`flex items-start gap-3 ${msg.sender === "customer" ? "justify-end" : ""}`}>
                  {msg.sender === "agent" && <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800"><Bot size={19} /></span>}
                  <div className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed shadow-sm ${msg.sender === "customer" ? "rounded-tr-sm bg-emerald-700 text-white" : "rounded-tl-sm border border-slate-200 bg-white"}`}>
                    <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{msg.content}</p>
                    {msg.attachments?.map(file => (
                      <a key={file.url} href={BACKEND_URL + file.url} className="mt-2 flex items-center gap-2 rounded-lg border p-2 text-sm">
                        <FileText size={16}/><span className="truncate">{file.name}</span>
                      </a>
                    ))}
                  </div>
                </div>
              ))}
              {sendingChat && <p className="text-sm text-slate-500">Assistant is typing…</p>}
              {chatMessages.length <= 1 && !sendingChat && (
                <div className="flex flex-wrap gap-2 sm:pl-12">
                  {["When are you open?", "What do you offer?", "How much does it cost?"].map(text =>
                    <button key={text} onClick={() => setChatInput(text)}
                      className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-emerald-800 hover:border-emerald-500">{text}</button>
                  )}
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          </div>
          <form onSubmit={handleSendMessage} className="shrink-0 border-t border-slate-200 p-3 sm:p-5">
            <div className="mx-auto max-w-3xl">
              <div className="flex items-center gap-2 rounded-2xl border border-slate-300 p-2 pl-4 focus-within:border-emerald-600">
                <input aria-label="Customer message" className="min-w-0 flex-1 text-base outline-none" value={chatInput}
                  onChange={e => setChatInput(e.target.value)} placeholder="Ask as a customer…" />
                <button aria-label="Send test message" disabled={sendingChat || !chatInput.trim()}
                  className="rounded-xl bg-emerald-700 p-3 text-white disabled:opacity-40">
                  {sendingChat ? <Loader2 className="animate-spin" size={18}/> : <Send size={18}/>}
                </button>
              </div>
              <p className="mt-2 text-center text-xs text-slate-500">This uses your live assistant. Test requests can create real orders or bookings.</p>
            </div>
          </form>
        </div>
        {showLogs && (
          <aside className="absolute inset-0 z-10 flex flex-col bg-slate-900 text-white xl:static xl:w-80">
            <div className="flex items-center justify-between border-b border-white/10 p-4">
              <h2 className="font-semibold">Session activity</h2>
              <button aria-label="Close activity" className="p-2" onClick={() => setShowLogs(false)}><X size={18}/></button>
            </div>
            <ol className="overflow-y-auto p-5 font-mono text-sm leading-relaxed text-emerald-200">
              {agentLogs.map((log, index) => <li key={index} className="mb-4 [overflow-wrap:anywhere]">{log}</li>)}
            </ol>
          </aside>
        )}
      </div>
    </section>
  );
}
