"use client";

import React from "react";
import Sidebar from "./Sidebar";
import TrialCountdown from "./TrialCountdown";
import ErrorBanner from "../ui/ErrorBanner";
import UniversalSearch from "./UniversalSearch";
import OrderBell from "../orders/OrderBell";
import type { Order } from "@/lib/api";
import { UserCircle2, ChevronDown } from "lucide-react";
import type { Business } from "@/lib/api";

type Tab = "overview" | "ingest" | "catalog" | "playground" | "integrations" | "orders" | "calendar" | "leads" | "chats" | "analytics";

interface DashboardShellProps {
  onOrderStatus: (id:string, status:Order["status"])=>Promise<void>;
  updating: string | null;
  activeBusiness: Business;
  trialEnd?: string;
  tab: Tab;
  onTabChange: (tab: Tab) => void;
  onLogout: () => void;
  error: string | null;
  onDismissError: () => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
  children: React.ReactNode;
}

export default function DashboardShell({
  activeBusiness, onOrderStatus, updating,
  trialEnd,
  tab,
  onTabChange,
  onLogout,
  error,
  onDismissError,
  theme,
  toggleTheme,
  children,
}: DashboardShellProps) {

  const [pending,setPending] = React.useState(0);
  const workspace = tab === "chats" || tab === "playground";
  return (
    <div data-dashboard-shell className="fixed inset-0 h-dvh overflow-hidden flex bg-[#F8FAFC] text-slate-900 relative">
      {/* 1. Left Sidebar Navigation */}
      <OrderBell key={activeBusiness.id} business={activeBusiness.id} setCount={setPending}
        showOrders={() => onTabChange("orders")} update={onOrderStatus} updating={updating} />
      <Sidebar
        pending={pending}
        activeBusiness={activeBusiness}
        tab={tab}
        onTabChange={onTabChange}
        onLogout={() => {
          if ("serviceWorker" in navigator) void navigator.serviceWorker.getRegistration()
            .then(reg => reg?.pushManager?.getSubscription()).then(sub => sub?.unsubscribe()).catch(() => {});
          onLogout();
        }}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      {/* 2. Main Content Center */}
      <main className="min-w-0 flex-1 flex flex-col pt-[69px] md:pt-0 overflow-hidden relative z-10">
        {/* Top Header Area */}
        <header className="h-16 border-b border-slate-200 bg-white hidden md:flex items-center justify-between px-4 sm:px-8 shrink-0 z-20">
          <div className="flex-1 min-w-0">
            <UniversalSearch />
          </div>
          
          <div className="flex items-center gap-4">
            <div className="h-6 w-px bg-slate-200 mx-2 hidden sm:block"></div>
            
            <button className="flex items-center gap-2 hover:bg-slate-50 p-1.5 rounded-md transition-colors hidden sm:flex">
              <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-xs">
                {activeBusiness.name.charAt(0).toUpperCase()}
              </div>
              <span className="max-w-32 truncate text-sm font-medium text-slate-700">{activeBusiness.name}</span>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>

            <button className="sm:hidden p-1 text-slate-400">
              <UserCircle2 className="w-6 h-6" />
            </button>
          </div>
        </header>
        {trialEnd && <TrialCountdown key={activeBusiness.id + trialEnd} workspace={activeBusiness.id} end={trialEnd} />}

        {activeBusiness.api_settings?.ai_enabled === false && (
          <button onClick={() => onTabChange("integrations")} className="bg-amber-50 py-2 text-sm font-medium text-amber-900">
            WhatsApp auto-replies paused · Manage in Settings
          </button>
        )}

        {/* Scrollable Center Content */}
        <div className={workspace ? "min-h-0 flex flex-1 flex-col" : "min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-3 sm:p-5 relative custom-scrollbar"} data-lenis-prevent>
          <ErrorBanner message={error} onDismiss={onDismissError} />
          <div className={workspace ? "min-h-0 flex-1" : "max-w-5xl mx-auto w-full"}>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
