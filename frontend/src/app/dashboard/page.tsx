"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { watchChats } from "@/lib/chatStream";
import { bindDashboardSession, api, BACKEND_URL } from "@/lib/api";
import type { Opportunity, Business, CatalogItem, DocumentInfo, ChatMessage, Order, Conversation, Message } from "@/lib/api";
import { Loader2 } from "lucide-react";

// Modular UI Components
import DashboardShell from "@/components/layout/DashboardShell";
import TabTransition from "@/components/ui/TabTransition";
import OverviewTab from "@/components/overview/OverviewTab";
import IngestTab from "@/components/ingest/IngestTab";
import CatalogTab from "@/components/catalog/CatalogTab";
import PlaygroundTab from "@/components/playground/PlaygroundTab";
import IntegrationsTab from "@/components/integrations/IntegrationsTab";
import OrdersTab from "@/components/orders/OrdersTab";
import CalendarTab from "@/components/calendar/CalendarTab";
import CustomersTab from "@/components/leads/CustomersTab";
import ChatsTab from "@/components/chats/ChatsTab";
import AnalyticsTab from "@/components/analytics/AnalyticsTab";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";

type Tab = "overview" | "ingest" | "catalog" | "playground" | "integrations" | "orders" | "calendar" | "leads" | "chats" | "analytics";

export default function Dashboard() {
  const router = useRouter();
  const [activeBusiness, setActiveBusiness] = useState<Business | null>(null);
  const [loadingBusiness, setLoadingBusiness] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Theme Mode Settings
  const [theme, setTheme] = useState<"dark" | "light">("light");

  // Dashboard Stats & State
  const [tab, navigate] = useState<Tab>("overview");
  const [opportunity, selectOpportunity] = useState<Opportunity>("overview");
  function setTab(next: Tab) {
    selectOpportunity("overview");
    navigate(next);
  }
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [documentsPage, setDocumentsPage] = useState(1);
  const [documentsTotal, setDocumentsTotal] = useState(0);

  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogTotal, setCatalogTotal] = useState(0);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersTotal, setOrdersTotal] = useState(0);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  
  const [chats, setChats] = useState<Conversation[]>([]);
  const [chatsPage, setChatsPage] = useState(1);
  const [chatsTotal, setChatsTotal] = useState(0);
  const [loadingChats, setLoadingChats] = useState(false);
  
  const [account, setAccount] = useState<{role:string; email:string} | null>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  
  // Form States
  const [urlInput, setUrlInput] = useState("");
  const [ingestingUrl, setIngestingUrl] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  
  const [catalogName, setCatalogName] = useState("");
  const [catalogPrice, setCatalogPrice] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("");
  const [catalogDesc, setCatalogDesc] = useState("");
  const [savingCatalog, setSavingCatalog] = useState(false);

  // Chat/Playground States
  const chatSession = useRef<string | undefined>(undefined);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [sendingChat, setSendingChat] = useState(false);
  const [agentLogs, setAgentLogs] = useState<string[]>([]);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Synchronize client-side theme loading on mount and auto-load active business session
  useEffect(() => {
    localStorage.setItem("anytimellm-theme", "light");
    setTheme("light");
    document.documentElement.classList.remove("dark");

    const savedToken = localStorage.getItem("anytimellm-token");
    if (savedToken) {
      const unbind = bindDashboardSession(savedToken);
      const changed = () => localStorage.getItem("anytimellm-token") !== savedToken;
      const checkSession = () => {
        if (changed()) window.location.replace("/login");
      };
      window.addEventListener("storage", checkSession);
      window.addEventListener("pageshow", checkSession);
      api.getMe()
        .then(async user => {
          const plan = await api.getSubscription(user.business_id);
          if (changed()) return;
          if (plan.workspace_locked) {
            window.location.replace("/pricing?trial=ended");
            return;
          }
          setAccount(user);
          setSubscription(plan);
          return api.getMyBusiness();
        })
        .then(biz => {
          if (biz && !changed()) {
            setActiveBusiness(biz);
          }
        })
        .catch(err => {
          if (changed() || err?.message === "Trial expired") return;
          console.error("Failed to load saved session:", err);
          localStorage.removeItem("anytimellm-active-business-id");
          localStorage.removeItem("anytimellm-token");
          window.location.href = "/login";
        })
        .finally(() => {
          setLoadingBusiness(false);
        });
      return () => {
        unbind();
        window.removeEventListener("storage", checkSession);
        window.removeEventListener("pageshow", checkSession);
      };
    } else {
      window.location.href = "/login";
    }
  }, [router]);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    localStorage.setItem("anytimellm-theme", nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  };

  useEffect(() => {
    if (activeBusiness?.onboarding_status === "completed") {
      fetchBusinessData();
      // Initialize playground greeting
      setChatMessages([
        {
          sender: "agent",
          content: `Hello! I am ${activeBusiness.name}'s virtual assistant. How can I help you check the catalog, make an order, or read our docs today?`,
          created_at: new Date().toISOString()
        }
      ]);
      setAgentLogs([
        "Chat Session Started"
      ]);
    }
  }, [activeBusiness]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    if (!activeBusiness || tab !== "overview" || activeBusiness.onboarding_status !== "completed") return;
    let active = true;
    const refresh = () => {
      if (document.hidden) return;
      api.getDashboardStats(activeBusiness.id).then(next => {
        if (active) setStats(next);
      }).catch(() => {});
    };
    refresh();
    window.addEventListener("orders-changed", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("orders-changed", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [activeBusiness, tab]);

  // Background polling for orders & Real-time Server-Sent Events (SSE) for chats
  useEffect(() => {
    if (!activeBusiness) return;
    
    if (tab !== "chats" && tab !== "orders") return;
    const controller = new AbortController();
    const { signal } = controller;
    const businessId = activeBusiness.id;
    let timer: ReturnType<typeof setTimeout>;
    let busy = false;
    let pending = false;
    let polling = tab === "orders";

    const refresh = async () => {
      if (signal.aborted) return;
      if (busy) {
        pending = true;
        return;
      }
      busy = true;
      try {
        if (tab === "chats") {
          const data = await api.getChats(businessId, chatsPage, 10);
          if (signal.aborted) return;
          setChats(data.items);
          setChatsTotal(data.total);
        } else {
          const data = await api.getOrders(businessId, ordersPage, 10);
          if (signal.aborted) return;
          setOrders(data.items);
          setOrdersTotal(data.total);
        }
      } catch (err) {
        if (!signal.aborted) console.error("Dashboard update failed", err);
      } finally {
        busy = false;
        if (!signal.aborted && (pending || polling)) {
          clearTimeout(timer);
          timer = setTimeout(refresh, pending ? 250 : 5000);
          pending = false;
        }
      }
    };

    if (tab === "chats") {
      const token = localStorage.getItem("anytimellm-token");
      if (!token) return;
      const url = `${BACKEND_URL}/api/businesses/${businessId}/chats/stream`;
      const fallback = () => {
        if (signal.aborted) return;
        polling = true;
        void refresh();
      };
      void watchChats(url, token, signal, refresh).then(fallback, fallback);
    } else {
      timer = setTimeout(refresh, 5000);
    }
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [tab, activeBusiness, chatsPage, ordersPage]);

  const fetchDocumentsPage = async (page: number) => {
    if (!activeBusiness) return;
    try {
      const data = await api.getDocuments(activeBusiness.id, page, 10);
      setDocuments(data.items);
      setDocumentsPage(data.page);
      setDocumentsTotal(data.total);
    } catch (err) {
      console.error("Failed to fetch documents page:", err);
    }
  };

  const fetchCatalogPage = async (page: number) => {
    if (!activeBusiness) return;
    try {
      const data = await api.getCatalog(activeBusiness.id, page, 10);
      setCatalog(data.items);
      setCatalogPage(data.page);
      setCatalogTotal(data.total);
    } catch (err) {
      console.error("Failed to fetch catalog page:", err);
    }
  };

  const fetchOrdersPage = async (page: number) => {
    if (!activeBusiness) return;
    try {
      const data = await api.getOrders(activeBusiness.id, page, 10);
      setOrders(data.items);
      setOrdersPage(data.page);
      setOrdersTotal(data.total);
    } catch (err) {
      console.error("Failed to fetch orders page:", err);
    }
  };

  useEffect(() => {
    const clearInbox = () => {
      setChats([]);
      setChatsPage(1);
      setChatsTotal(0);
    };
    window.addEventListener("whatsapp-disconnected", clearInbox);
    return () => window.removeEventListener("whatsapp-disconnected", clearInbox);
  }, []);

  const fetchChatsPage = async (page: number) => {
    if (!activeBusiness) return;
    try {
      const data = await api.getChats(activeBusiness.id, page, 10);
      setChats(data.items);
      setChatsPage(data.page);
      setChatsTotal(data.total);
    } catch (err) {
      console.error("Failed to fetch chats page:", err);
    }
  };

  useEffect(() => {
    if (!activeBusiness) return;
    let cancelled = false;
    const refresh = () => {
      api.getSubscription(activeBusiness.id).then(data => {
        if (cancelled) return;
        if (data.workspace_locked) window.location.replace("/pricing?trial=ended");
        else setSubscription(data);
      }).catch(() => {});
    };
    refresh();
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 60000);
    const end = subscription?.status === "trialing" && subscription.subscription_end_date;
    const deadline = end ? window.setTimeout(refresh, Math.max(1000, Date.parse(end) - Date.now() + 500)) : undefined;
    return () => { cancelled = true; window.clearInterval(timer); window.clearTimeout(deadline); window.removeEventListener("focus", refresh); };
  }, [activeBusiness, subscription?.status, subscription?.subscription_end_date]);

  const fetchBusinessData = async () => {
    if (!activeBusiness) return;
    try {
      const [docsData, catalogData, ordersData, chatsData] = await Promise.all([
        api.getDocuments(activeBusiness.id, documentsPage, 10),
        api.getCatalog(activeBusiness.id, catalogPage, 10),
        api.getOrders(activeBusiness.id, ordersPage, 10),
        api.getChats(activeBusiness.id, chatsPage, 10)
      ]);
      setDocuments(docsData.items);
      setDocumentsPage(docsData.page);
      setDocumentsTotal(docsData.total);
      
      setCatalog(catalogData.items);
      setCatalogPage(catalogData.page);
      setCatalogTotal(catalogData.total);
      
      setOrders(ordersData.items);
      setOrdersPage(ordersData.page);
      setOrdersTotal(ordersData.total);
      
      setChats(chatsData.items);
      setChatsPage(chatsData.page);
      setChatsTotal(chatsData.total);
      
    } catch (err: any) {
      console.error(err);
      setError("Failed to fetch business data. Check if backend server is running.");
    }
  };

  const handleRefreshOrders = async () => {
    if (!activeBusiness) return;
    setLoadingOrders(true);
    try {
      const ordersData = await api.getOrders(activeBusiness.id, ordersPage, 10);
      setOrders(ordersData.items);
      setOrdersTotal(ordersData.total);
    } catch (err) {
      setError("Failed to refresh orders.");
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: Order["status"]) => {
    if (!activeBusiness) return;
    setUpdatingOrderId(orderId);
    setError(null);
    try {
      const updated = await api.updateOrderStatus(activeBusiness.id, orderId, status);
      window.dispatchEvent(new Event("orders-changed"));
      if (updated.notification_error) {
        setError(`Order ${status}, but the customer wasn't told on WhatsApp. ${updated.notification_error}`);
      }
      const ordersData = await api.getOrders(activeBusiness.id, ordersPage, 10);
      setOrders(ordersData.items);
      setOrdersTotal(ordersData.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update order status.");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleRefreshChats = async () => {
    if (!activeBusiness) return;
    setLoadingChats(true);
    try {
      const chatsData = await api.getChats(activeBusiness.id, chatsPage, 10);
      setChats(chatsData.items);
      setChatsTotal(chatsData.total);
    } catch (err) {
      setError("Failed to refresh chats.");
    } finally {
      setLoadingChats(false);
    }
  };

  const handleSendManualReply = async (conversationId: string, content: string) => {
    if (!activeBusiness) return;
    setError(null);
    try {
      const newMsg = await api.sendChatMessage(activeBusiness.id, conversationId, content);
      setChats(prevChats => prevChats.map(c => {
        if (c.id === conversationId) {
          const exists = newMsg.id ? c.messages.some(m => m.id === newMsg.id) : false;
          return {
            ...c,
            is_ai_paused: true,
            ai_pause_reason: "human_takeover",
            last_message_content: content,
            messages: exists ? c.messages : [...c.messages, newMsg]
          };
        }
        return c;
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send manual reply.");
      throw err;
    }
  };

  const handleToggleChatPause = async (conversationId: string, isPaused: boolean) => {
    if (!activeBusiness) return;
    try {
      const updated = await api.updateChatSettings(activeBusiness.id, conversationId, { is_ai_paused: isPaused });
      setChats(prevChats => prevChats.map(c => {
        if (c.id === conversationId) {
          return {
            ...c,
            is_ai_paused: updated.is_ai_paused,
            ai_pause_reason: updated.ai_pause_reason
          };
        }
        return c;
      }));
    } catch (err) {
      setError("Failed to toggle AI Agent pause state.");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeBusiness) return;
    
    setUploadingFile(true);
    setError(null);
    
    // Add placeholder document to list immediately
    const tempDoc: DocumentInfo = {
      id: "temp-id",
      file_name: file.name,
      file_type: file.name.split(".").pop() || "txt",
      status: "processing",
      created_at: new Date().toISOString()
    };
    setDocuments(prev => [tempDoc, ...prev]);

    try {
      const doc = await api.uploadFile(activeBusiness.id, file);
      await fetchCatalogPage(1);
      setDocuments(prev => prev.map(d => d.id === "temp-id" ? doc : d));
    } catch (err: any) {
      setError(err.message || "Failed to upload file.");
      setDocuments(prev => prev.map(d => d.id === "temp-id" ? { ...d, status: "failed" } : d));
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleCrawlUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim() || !activeBusiness) return;
    
    setIngestingUrl(true);
    setError(null);
    
    const tempDoc: DocumentInfo = {
      id: "temp-url-id",
      file_name: urlInput,
      file_type: "html",
      status: "processing",
      created_at: new Date().toISOString()
    };
    setDocuments(prev => [tempDoc, ...prev]);
    const targetUrl = urlInput;
    setUrlInput("");

    try {
      const doc = await api.crawlUrl(activeBusiness.id, targetUrl);
      setDocuments(prev => prev.map(d => d.id === "temp-url-id" ? doc : d));
    } catch (err: any) {
      setError(err.message || "Failed crawling URL.");
      setDocuments(prev => prev.map(d => d.id === "temp-url-id" ? { ...d, status: "failed" } : d));
    } finally {
      setIngestingUrl(false);
    }
  };

  const handleDeleteDocument = async (documentId: string) => {
    if (!activeBusiness) return;
    if (!confirm("Are you sure you want to delete this document from the AI memory? This cannot be undone.")) return;
    try {
      await api.deleteDocument(activeBusiness.id, documentId);
      await fetchDocumentsPage(documentsPage);
      const statsData = await api.getDashboardStats(activeBusiness.id).catch(() => null);
      if (statsData) setStats(statsData);
    } catch (err: any) {
      setError(err.message || "Failed to delete document.");
    }
  };

  const handleShareDocument = async (documentId: string, isShared: boolean) => {
    if (!activeBusiness) return;
    try {
      const updated = await api.shareDocument(activeBusiness.id, documentId, isShared);
      setDocuments(prev => prev.map(d => d.id === documentId ? updated : d));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't change whether customers can get this file.");
    }
  };

  const handleAddCatalogItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catalogName.trim() || !activeBusiness) return;
    
    setSavingCatalog(true);
    setError(null);
    try {
      await api.addCatalogItem(activeBusiness.id, {
        name: catalogName,
        price: catalogPrice ? parseFloat(catalogPrice) : 0,
        category: catalogCategory || "General",
        description: catalogDesc
      });
      await fetchCatalogPage(1);
      
      // Reset form
      setCatalogName("");
      setCatalogPrice("");
      setCatalogCategory("");
      setCatalogDesc("");
    } catch (err: any) {
      setError("Failed to add catalog item.");
    } finally {
      setSavingCatalog(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeBusiness || sendingChat) return;

    const userMessage: ChatMessage = {
      sender: "customer",
      content: chatInput,
      created_at: new Date().toISOString()
    };
    
    setChatMessages(prev => [...prev, userMessage]);
    const promptText = chatInput;
    setChatInput("");
    setSendingChat(true);

    // Update Logs
    setAgentLogs(prev => [
      ...prev,
      "Inbound customer query"
    ]);

    try {
      const { session_token, ...reply } = await api.chatWithAgent(activeBusiness.id, promptText, chatSession.current);
      chatSession.current = session_token;
      
      setAgentLogs(prev => [
        ...prev,
        "Response dispatched to client"
      ]);

      setChatMessages(prev => [...prev, reply]);
      fetchBusinessData();
    } catch (err: any) {
      setAgentLogs(prev => [...prev, `[ERROR] Execution failed: ${err.message}`]);
      setError("Failed to chat with AI agent.");
    } finally {
      setSendingChat(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // If loading business or not logged in, show the premium loading sequence
  if (loadingBusiness || !activeBusiness) {
    return (
      <div className="min-h-screen w-full bg-background flex flex-col items-center justify-center text-foreground">
        <div className="flex flex-col items-center gap-4">
          <span className="font-display-lg text-lg tracking-[0.4em] font-medium uppercase animate-pulse">ANYTIMELLM</span>
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="font-mono text-[9px] tracking-[0.2em] text-muted uppercase">VERIFYING SECURE CONSOLE SESSION...</span>
        </div>
      </div>
    );
  }

  // If onboarding is incomplete, render the setup wizard
  if (activeBusiness && activeBusiness.onboarding_status !== "completed") {
    return (
      <OnboardingWizard
        key={activeBusiness.id}
        activeBusiness={activeBusiness}
        onComplete={setActiveBusiness}
      />
    );
  }

  // Once tenant is active, render modular shell & feature tabs
  return (
    <DashboardShell
      onOrderStatus={handleUpdateOrderStatus}
      updating={updatingOrderId}
      trialEnd={subscription?.status === "trialing" ? subscription.subscription_end_date : undefined}
      activeBusiness={activeBusiness}
      tab={tab}
      onTabChange={setTab}
      onLogout={() => {
        void api.logout().catch(() => console.warn("Could not end the server session."));
        setActiveBusiness(null);
        localStorage.removeItem("anytimellm-active-business-id");
        localStorage.removeItem("anytimellm-token");
        router.push("/");
      }}
      error={error}
      onDismissError={() => setError(null)}
      theme={theme}
      toggleTheme={toggleTheme}
    >
      <TabTransition tabKey={tab}>
        {tab === "overview" && (
          <OverviewTab
            onOpportunity={(action) => {
              selectOpportunity(action);
              navigate("leads");
            }}
            activeBusiness={activeBusiness}
            documents={documents}
            catalog={catalog}
            orders={orders}
            copied={copied}
            copyToClipboard={copyToClipboard}
            onTabChange={setTab}
            onUpdateBusiness={setActiveBusiness}
            subscription={subscription}
            stats={stats}
          />
        )}
        {tab === "ingest" && (
          <IngestTab
            documents={documents}
            urlInput={urlInput}
            setUrlInput={setUrlInput}
            ingestingUrl={ingestingUrl}
            uploadingFile={uploadingFile}
            fileInputRef={fileInputRef}
            handleFileUpload={handleFileUpload}
            handleCrawlUrl={handleCrawlUrl}
            onDeleteDocument={handleDeleteDocument}
            onShareDocument={handleShareDocument}
            onRefresh={fetchBusinessData}
            page={documentsPage}
            total={documentsTotal}
            limit={10}
            onPageChange={fetchDocumentsPage}
          />
        )}
        {tab === "catalog" && (
          <CatalogTab
            catalog={catalog}
            catalogName={catalogName}
            setCatalogName={setCatalogName}
            catalogPrice={catalogPrice}
            setCatalogPrice={setCatalogPrice}
            catalogCategory={catalogCategory}
            setCatalogCategory={setCatalogCategory}
            catalogDesc={catalogDesc}
            setCatalogDesc={setCatalogDesc}
            savingCatalog={savingCatalog}
            handleAddCatalogItem={handleAddCatalogItem}
            page={catalogPage}
            total={catalogTotal}
            limit={10}
            onPageChange={fetchCatalogPage}
          />
        )}
        {tab === "playground" && (
          <PlaygroundTab
            onReset={() => {
              chatSession.current = undefined;
              setChatMessages([]);
              setChatInput("");
              setAgentLogs([]);
            }}
            chatInput={chatInput}
            setChatInput={setChatInput}
            chatMessages={chatMessages}
            sendingChat={sendingChat}
            agentLogs={agentLogs}
            chatEndRef={chatEndRef}
            handleSendMessage={handleSendMessage}
          />
        )}
        {tab === "integrations" && (
          <IntegrationsTab
            key={activeBusiness.id}
            account={account}
            subscription={subscription}
            activeBusiness={activeBusiness}
            onUpdateBusiness={(biz) => setActiveBusiness(biz)}
          />
        )}
        {tab === "orders" && (
          <OrdersTab
            orders={orders}
            loading={loadingOrders}
            onRefresh={handleRefreshOrders}
            onUpdateStatus={handleUpdateOrderStatus}
            updatingOrderId={updatingOrderId}
            page={ordersPage}
            total={ordersTotal}
            limit={10}
            onPageChange={fetchOrdersPage}
          />
        )}
        {tab === "calendar" && <CalendarTab businessId={activeBusiness.id} />}
        {tab === "leads" && <CustomersTab initial={opportunity} business={activeBusiness.name} />}
        {tab === "chats" && activeBusiness && (
          <ChatsTab
            businessId={activeBusiness.id}
            chats={chats}
            loading={loadingChats}
            onRefresh={handleRefreshChats}
            onSendReply={handleSendManualReply}
            onTogglePause={handleToggleChatPause}
            onTabChange={setTab}
            page={chatsPage}
            total={chatsTotal}
            limit={10}
            onPageChange={fetchChatsPage}
          />
        )}
        {tab === "analytics" && (
          <AnalyticsTab key={activeBusiness.id} businessId={activeBusiness.id} />
        )}
      </TabTransition>
    </DashboardShell>
  );
}
