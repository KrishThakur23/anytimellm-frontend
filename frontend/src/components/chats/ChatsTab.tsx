"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Loader2, 
  RefreshCw, 
  MessageSquare, 
  Send, 
  Search, 
  Phone,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  X
} from "lucide-react";
import { api } from "@/lib/api";
import type { Conversation } from "@/lib/api";
import { displayPhone } from "@/lib/contact";

function reviewNotice(chat: Conversation) {
  if (!chat.is_ai_paused) return null;
  if (chat.ai_pause_reason === "delivery_failed") {
    return "WhatsApp couldn’t deliver the last reply. Check the conversation before replying manually or resuming AI.";
  }
  if (chat.ai_pause_reason === "reply_unconfirmed") {
    return "Reply unconfirmed. Check WhatsApp and any order or booking changes before responding.";
  }
  if (chat.ai_pause_reason === "reply_failed") {
    return "No automatic reply was sent. Check recent orders and bookings, then reply manually.";
  }
  if (chat.ai_pause_reason === "possible_bot_loop") {
    return "AI paused after repeated replies. Check for an automated conversation before resuming.";
  }
  if (chat.ai_pause_reason === "document_failed") {
    return "File delivery failed. Check WhatsApp before sending the file manually.";
  }
  return null;
}

interface ChatsTabProps {
  businessId: string;
  chats: Conversation[];
  loading: boolean;
  onRefresh: () => void;
  onSendReply: (conversationId: string, content: string) => Promise<void>;
  onTogglePause: (conversationId: string, isPaused: boolean) => Promise<void>;
  onTabChange?: (tab: "overview" | "ingest" | "catalog" | "playground" | "integrations" | "orders" | "chats" | "analytics") => void;
  page: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
}

export default function ChatsTab({
  businessId,
  chats,
  loading,
  onRefresh,
  onSendReply,
  onTogglePause,
  onTabChange,
  page,
  total,
  limit,
  onPageChange,
}: ChatsTabProps) {
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [history, setHistory] = useState<{id: string; messages: Conversation["messages"]; has_older: boolean} | null>(null);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const historyRequest = useRef(0);
  const resetHistory = () => {
    historyRequest.current++;
    setHistory(null);
    setHistoryBusy(false);
    setHistoryError(false);
  };
  const chooseChat = (id: string | null) => {
    resetHistory();
    setSelectedChatId(id);
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const replyText = selectedChatId ? drafts[selectedChatId] ?? "" : "";
  const setReplyText = (text: string) => {
    if (!selectedChatId) return;
    setDrafts(previous => {
      const next = { ...previous };
      if (text) next[selectedChatId] = text;
      else delete next[selectedChatId];
      return next;
    });
  };
  const [sendingReply, setSendingReply] = useState(false);

  // States for initiating a new chat
  const [showInitiateModal, setShowInitiateModal] = useState(false);
  const [newChatPhone, setNewChatPhone] = useState("");
  const [newChatName, setNewChatName] = useState("");
  const [newChatMessage, setNewChatMessage] = useState("");
  const [initiatingChat, setInitiatingChat] = useState(false);
  const [initiateError, setInitiateError] = useState<string | null>(null);
  
  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (history) return;
    if (threadEndRef.current && threadEndRef.current.parentElement) {
      const container = threadEndRef.current.parentElement;
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth"
      });
    }
  }, [selectedChatId, chats, history]);

  const handleInitiateChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatPhone.trim() || !newChatMessage.trim()) return;

    setInitiatingChat(true);
    setInitiateError(null);
    try {
      const newConv = await api.initiateChat(
        businessId,
        newChatPhone.trim(),
        newChatMessage.trim(),
        newChatName.trim() || undefined
      );
      
      // Reset inputs & close modal
      setNewChatPhone("");
      setNewChatName("");
      setNewChatMessage("");
      setShowInitiateModal(false);
      
      // Auto-select the newly created chat conversation & refresh parent feed list
      chooseChat(newConv.id);
      onRefresh();
    } catch (err: any) {
      setInitiateError(err.message || "Failed to initiate new conversation.");
    } finally {
      setInitiatingChat(false);
    }
  };

  const renderInitiateModal = () => {
    if (!showInitiateModal) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 relative">
          <button
            type="button"
            onClick={() => setShowInitiateModal(false)}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-650 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <h3 className="font-display text-lg font-bold text-slate-900 mb-1">
            Start a New Conversation
          </h3>
          <p className="font-body text-xs text-slate-500 mb-6">
            Sends a WhatsApp message from your linked number. The AI stays out of this chat until you resume it.
          </p>

          <form onSubmit={handleInitiateChat} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase mb-1.5">
                Customer Phone Number
              </label>
              <input
                type="text"
                placeholder="With country code, e.g. 91 98765 43210"
                value={newChatPhone}
                onChange={(e) => setNewChatPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 font-body text-sm px-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-500 transition-all duration-300 font-semibold text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase mb-1.5">
                Customer Name (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. John Doe"
                value={newChatName}
                onChange={(e) => setNewChatName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 font-body text-sm px-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-500 transition-all duration-300 font-semibold text-slate-800"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase mb-1.5">
                Initial Message
              </label>
              <textarea
                placeholder="Type your first message here..."
                value={newChatMessage}
                onChange={(e) => setNewChatMessage(e.target.value)}
                rows={3}
                className="w-full bg-slate-50 border border-slate-200 font-body text-sm px-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-500 transition-all duration-300 font-semibold text-slate-800 resize-none"
                required
              />
            </div>

            {initiateError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-650 font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{initiateError}</span>
              </div>
            )}

            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowInitiateModal(false)}
                className="px-4 py-2 border border-slate-200 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition-colors text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={initiatingChat || !newChatPhone.trim() || !newChatMessage.trim()}
                className="px-5 py-2 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-colors disabled:opacity-40 text-sm flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                {initiatingChat ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Initiate Chat
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  if (!loading && chats.length === 0) {
    return (
      <>
        <div className="h-full flex flex-col overflow-auto text-left p-5 gap-4">
          <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4 shrink-0">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Live Chats
              </h1>
              <p className="font-body text-sm text-slate-500 mt-1">
                Read messages and reply to your customers.
              </p>
            </div>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-white border border-slate-200 rounded-xl shadow-sm">
            <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center mb-4 border border-slate-100">
              <MessageSquare className="w-6 h-6 text-slate-400" />
            </div>
            <h3 className="font-semibold text-slate-800 text-lg">No chats yet</h3>
            <p className="text-sm text-slate-500 mt-2 max-w-md leading-relaxed">
              Link your WhatsApp in Settings to receive customer inquiries. Once linked, new conversations will appear here.
            </p>
            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={() => onTabChange?.("integrations")}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Connect Channels
              </button>
              <button
                onClick={() => setShowInitiateModal(true)}
                className="px-4 py-2 bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Start New Chat
              </button>
            </div>
          </div>
        </div>
        {renderInitiateModal()}
      </>
    );
  }

  const activeChat = chats.find(c => c.id === selectedChatId);

  const thread = history && history.id === activeChat?.id ? history : activeChat;
  const loadOlder = async () => {
    if (!thread?.messages.length || historyBusy) return;
    const requestId = ++historyRequest.current;
    setHistoryBusy(true);
    setHistoryError(false);
    try {
      const page = await api.getOlderMessages(businessId, thread.id, thread.messages[0].id);
      if (requestId === historyRequest.current) {
        setHistory({id: thread.id, ...page});
        threadEndRef.current?.parentElement?.scrollTo({top: 0});
      }
    } catch {
      if (requestId === historyRequest.current) setHistoryError(true);
    } finally {
      if (requestId === historyRequest.current) setHistoryBusy(false);
    }
  };

  const filteredChats = chats.filter(c => {
    const name = (c.customer_name || "").toLowerCase();
    const phone = (c.customer_phone || "").toLowerCase();
    const query = searchQuery.toLowerCase();
    return name.includes(query) || phone.includes(query);
  });

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendingReply || !replyText.trim() || !selectedChatId) return;

    setSendingReply(true);
    try {
      await onSendReply(selectedChatId, replyText);
      setReplyText("");
    } catch (err) {
      console.error(err);
    } finally {
      setSendingReply(false);
    }
  };




  const getRelativeTime = (timeStr: string) => {
    try {
      const date = new Date(timeStr);
      const delta = Math.round((Date.now() - date.getTime()) / 1000);
      if (delta < 60) return "now";
      const minutes = Math.round(delta / 60);
      if (minutes < 60) return `${minutes}m`;
      const hours = Math.round(minutes / 60);
      if (hours < 24) return `${hours}h`;
      return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    } catch (e) {
      return "";
    }
  };

  const getFormatTimeOnly = (timeStr: string) => {
    try {
      const date = new Date(timeStr);
      return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return "";
    }
  };

  return (
    <div className="flex h-full min-h-0 bg-white text-left">
      <div className="flex min-w-0 flex-1 overflow-hidden">
        <div className={`w-full shrink-0 flex-col border-r border-slate-200 bg-white lg:w-[clamp(18rem,32%,25rem)] ${activeChat ? "hidden lg:flex" : "flex"}`}>
          <div className="flex items-center justify-between px-4 pt-4">
            <h1 className="font-display text-xl font-bold">Live Chats</h1>
            <div className="flex items-center gap-1">
              <button aria-label="Refresh chats" title="Refresh chats" onClick={onRefresh} disabled={loading}
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
                <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
              </button>
              <button onClick={() => setShowInitiateModal(true)}
                className="flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
                <MessageSquare className="size-4" /> New chat
              </button>
            </div>
          </div>
          {/* Search bar */}
          <div className="p-3 border-b border-slate-200 bg-white shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-100 border-none rounded-lg pl-9 pr-4 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>
          </div>

          {/* List feed */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {loading && chats.length === 0 ? (
              <div className="p-8 text-center flex flex-col items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
              </div>
            ) : filteredChats.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {searchQuery ? "No matching chats found" : "No active chats"}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredChats.map((c) => {
                  const isSelected = selectedChatId === c.id;
                  const initials = (c.customer_name || "WA")
                    .split(" ")
                    .map(n => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                    
                  const selectionClass = isSelected
                    ? "bg-emerald-50 border-l-2 border-l-emerald-600"
                    : "hover:bg-slate-50 border-l-2 border-l-transparent";

                  // Semantic Status Dots (Mocked based on is_ai_paused for now)
                  const StatusIcon = c.is_ai_paused ? AlertCircle : CheckCircle2;
                  const statusColor = c.is_ai_paused ? "text-amber-500" : "text-emerald-500";

                  return (
                    <button type="button" aria-pressed={isSelected}
                      key={c.id}
                      onClick={() => chooseChat(c.id)}
                      className={`w-full px-4 py-3 flex gap-3 cursor-pointer transition-all duration-200 select-none ${selectionClass}`}
                    >
                      {/* Customer avatar */}
                      <div className="relative">
                        <div className="w-11 h-11 rounded-full bg-teal-100 flex items-center justify-center text-teal-800 font-bold text-sm shrink-0 border border-slate-100">
                          {initials}
                        </div>
                        <StatusIcon className={`w-3.5 h-3.5 absolute -bottom-0.5 -right-0.5 bg-white rounded-full ${statusColor}`} />
                      </div>

                      <div className="flex-1 min-w-0 text-left">
                        <div className="flex justify-between items-baseline mb-0.5">
                          <span className="font-semibold text-slate-900 text-sm truncate">
                            {c.customer_name || "WhatsApp User"}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium shrink-0 ml-1">
                            {c.messages.length > 0
                              ? getRelativeTime(c.messages[c.messages.length - 1].created_at)
                              : getRelativeTime(c.created_at)}
                          </span>
                        </div>

                        <p className="text-xs text-slate-500 truncate leading-snug">
                          {reviewNotice(c) && <strong className="mr-1 text-amber-800">Needs review</strong>}
                          {c.last_message_content || "No messages sent yet"}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          {/* Pagination Controls */}
          {total > limit && (
            <div className="flex items-center justify-between border-t border-slate-200 bg-white px-4 py-2 shrink-0">
              <button
                onClick={() => onPageChange(page - 1)}
                disabled={page === 1}
                className="relative inline-flex items-center rounded-md border border-slate-250 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-650 hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Prev
              </button>
              <span className="text-[10px] font-bold text-slate-500 font-mono">
                Page {page}/{Math.ceil(total / limit)}
              </span>
              <button
                onClick={() => onPageChange(page + 1)}
                disabled={page * limit >= total}
                className="relative inline-flex items-center rounded-md border border-slate-250 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-650 hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Chat thread detail */}
        <div className={`min-w-0 flex-1 flex-col relative bg-[#efeae2] ${activeChat ? "flex" : "hidden lg:flex"}`}>
          {activeChat && thread ? (
            <>
              {/* Header profile info */}
              <div className="px-3 py-3 border-b border-slate-200 flex justify-between items-center gap-2 shrink-0 bg-white">
                <div className="min-w-0 flex items-center gap-2">
                  <button aria-label="Back to chats"
                    onClick={() => chooseChat(null)}
                    className="lg:hidden flex items-center justify-center p-1.5 text-slate-500 hover:text-slate-800 transition-colors border border-slate-200 rounded-lg hover:bg-slate-50 bg-white mr-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0 text-left">
                    <h3 className="truncate font-bold text-base text-slate-900">
                      {activeChat.customer_name || "WhatsApp User"}
                    </h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-slate-500 truncate">
                        <Phone className="inline mr-1 w-3 h-3" />
                        {displayPhone(activeChat.customer_phone)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden xl:inline text-xs text-slate-600">{activeChat.is_ai_paused ? "AI paused" : "AI enabled"}</span>
                  {/* AI Agent Pause Toggle Button */}
                  <button
                    disabled={sendingReply}
                    onClick={() => onTogglePause(activeChat.id, !activeChat.is_ai_paused)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                      activeChat.is_ai_paused
                        ? "border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm"
                        : "border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 shadow-sm"
                    }`}
                  >
                    {activeChat.is_ai_paused ? "Resume AI" : "Pause AI"}
                  </button>
                </div>
              </div>

              {reviewNotice(activeChat) && (
                <div role="status" className="flex gap-2 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {reviewNotice(activeChat)}
                </div>
              )}

              {activeChat.is_ai_paused && !reviewNotice(activeChat) && (
                <p role="status" className="bg-white/90 px-4 py-2 text-xs text-slate-700">
                  {activeChat.ai_pause_reason === "phone_reply"
                    ? "You replied from your phone. AI resumes on the next customer message after an hour without a phone reply."
                    : activeChat.ai_pause_reason === "human_sending"
                      ? "AI paused for your reply. Check WhatsApp before retrying an interrupted send."
                      : "You’re handling this chat. Resume AI when you’re ready for it to answer new messages."}
                </p>
              )}

              {/* Chat messages feed */}
              <div className="min-h-0 flex-1 overflow-y-auto px-[5%] py-5 space-y-2 custom-scrollbar" style={{backgroundImage:"radial-gradient(#dcd6cb 1px, transparent 1px)",backgroundSize:"18px 18px"}}>
                {(thread.has_older || history) && (
                  <div className="flex flex-wrap justify-center gap-4 text-sm text-blue-700">
                    {thread.has_older && <button disabled={historyBusy} onClick={loadOlder}>
                      {historyBusy ? "Loading…" : "Older messages"}
                    </button>}
                    {history && <button onClick={resetHistory}>Back to latest</button>}
                    {historyError && <span role="alert">Could not load history. Try again.</span>}
                  </div>
                )}
                {thread.messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 p-8">
                    <MessageSquare className="w-12 h-12 text-slate-200 mb-2" />
                    <span className="text-sm font-medium">No messages yet.</span>
                  </div>
                ) : (
                  thread.messages.map((m, idx) => {
                    const isAgent = m.sender === "agent";
                    return (
                      <div key={m.id || idx} className={`flex ${isAgent ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[85%] rounded-xl px-3 py-2 text-[15px] leading-snug text-slate-900 shadow-sm ${isAgent ? "rounded-tr-sm bg-[#d9fdd3]" : "rounded-tl-sm bg-white"}`}>
                          <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.content}</span>
                          {m.delivery_failed && (
                            <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-red-800">
                              <AlertCircle size={14} aria-hidden="true" /> Not delivered
                            </span>
                          )}
                          <time className="float-right ml-3 mt-1 text-[11px] text-slate-500">{getFormatTimeOnly(m.created_at)}</time>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={threadEndRef} />
              </div>

              {/* Chat outbox reply form */}
              <form 
                onSubmit={handleSend}
                className="p-3 bg-[#f0f2f5] shrink-0 flex gap-2 items-end"
              >
                <div className="min-w-0 flex-1 bg-white rounded-3xl border border-slate-200 overflow-hidden focus-within:ring-2 focus-within:ring-[#2563EB]/20 focus-within:border-[#2563EB] transition-all shadow-sm">
                  <textarea
                    placeholder="Type a message"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    disabled={sendingReply}
                    className="w-full max-h-32 bg-transparent border-none px-4 py-3 text-[14px] focus:outline-none text-slate-900 placeholder:text-slate-400 resize-none overflow-y-auto"
                    rows={1}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        handleSend(e);
                      }
                    }}
                  />
                </div>
                
                <button
                  type="submit"
                  aria-label="Send message" disabled={sendingReply || !replyText.trim()}
                  className="w-11 h-11 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white flex items-center justify-center shrink-0 transition-all disabled:opacity-50 disabled:hover:bg-slate-900 mb-0 shadow-sm"
                >
                  {sendingReply ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4 ml-0.5" />
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[#f0f7f4] border-b-4 border-emerald-600">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4 border border-slate-200">
                <MessageSquare className="w-7 h-7 text-emerald-700" />
              </div>
              <h3 className="font-semibold text-slate-700">WhatsApp inbox</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-xs">
                Choose a conversation to read messages, pause AI replies or respond yourself.
              </p>
            </div>
          )}
        </div>
      </div>
      {renderInitiateModal()}
    </div>
  );
}
