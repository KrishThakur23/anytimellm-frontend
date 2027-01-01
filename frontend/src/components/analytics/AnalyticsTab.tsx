"use client";

import OrderValues, { money } from "@/components/orders/OrderValues";

import React, { useEffect, useState } from "react";
import { LineChart, TrendingUp, Bot, ShoppingBag, Wallet, Activity } from "lucide-react";
import { api } from "@/lib/api";

export default function AnalyticsTab({ businessId }: { businessId: string }) {
  const [stats, setStats] = useState<Awaited<ReturnType<typeof api.getAnalytics>> | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api.getAnalytics(businessId).then(data => {
      if (active) setStats(data);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [businessId, attempt]);

  if (failed) return <p role="alert">Could not load analytics. <button className="underline" onClick={() => {
    setFailed(false);
    setAttempt(value => value + 1);
  }}>Retry</button></p>;
  if (!stats) return <p role="status">Loading analytics…</p>;
  const enabled = stats.totalChats - stats.paused;
  const percentEnabled = stats.totalChats ? Math.round(100 * enabled / stats.totalChats) : 0;

  return (
    <div className="space-y-6 text-left pb-12">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <LineChart className="w-6 h-6 text-emerald-600" />
          Analytics & Performance
        </h1>
        <p className="font-body text-sm text-slate-500 mt-1 max-w-2xl">
          Confirmed orders created in the last 30 days and the current status of open WhatsApp chats.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Sales Volume */}
        <div className="bg-white border border-slate-200 rounded-xl min-w-0 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between gap-2 items-start [overflow-wrap:anywhere]">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Confirmed order value</p>
              <h3 className="text-3xl font-display font-bold text-slate-900">
                <OrderValues values={stats.orderValues ?? {"₹": stats.revenue}} />
              </h3>
            </div>
            <div className="w-9 h-9 shrink-0 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs font-medium text-emerald-600 bg-emerald-50 self-start max-w-full [overflow-wrap:anywhere] px-2 py-1 rounded-md">
            <TrendingUp className="w-4 h-4 shrink-0 mr-1" />
            Priced items only
          </div>
        </div>

        {/* Chats with AI enabled */}
        <div className="bg-white border border-slate-200 rounded-xl min-w-0 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between gap-2 items-start [overflow-wrap:anywhere]">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Chats with AI enabled</p>
              <h3 className="text-3xl font-display font-bold text-slate-900">
                {enabled}
              </h3>
            </div>
            <div className="w-9 h-9 shrink-0 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 border border-purple-100">
              <Bot className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs font-medium text-purple-600 bg-purple-50 self-start max-w-full [overflow-wrap:anywhere] px-2 py-1 rounded-md">
            <Activity className="w-4 h-4 shrink-0 mr-1" />
            Of {stats.totalChats} open chats
          </div>
        </div>

        {/* Total Orders */}
        <div className="bg-white border border-slate-200 rounded-xl min-w-0 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between gap-2 items-start [overflow-wrap:anywhere]">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Confirmed orders</p>
              <h3 className="text-3xl font-display font-bold text-slate-900">
                {stats.orderCount}
              </h3>
            </div>
            <div className="w-9 h-9 shrink-0 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs font-medium text-blue-600 bg-blue-50 self-start max-w-full [overflow-wrap:anywhere] px-2 py-1 rounded-md">
            <ShoppingBag className="w-4 h-4 shrink-0 mr-1" />
            Excludes pending and cancelled
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Items Table */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-100 bg-[#F8FAFC]">
            <h2 className="font-bold text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              Top Performing Items
            </h2>
          </div>
          <div className="p-0 overflow-x-auto">
            {stats.topItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-12 px-4">
                <ShoppingBag className="w-8 h-8 text-slate-200 mb-3" />
                <p className="text-sm font-semibold text-slate-500">No items sold yet</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="bg-white text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-5">Item Name</th>
                    <th className="py-3 px-5 text-right">Qty Sold</th>
                    <th className="py-3 px-5 text-right">Order value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {stats.topItems.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-5 font-semibold text-slate-800 text-sm">
                        {item.name}
                      </td>
                      <td className="py-3 px-5 text-right text-slate-600 text-sm font-medium">
                        {item.quantity}
                      </td>
                      <td className="py-3 px-5 text-right text-emerald-600 text-sm font-bold">
                        {money(item.currency ?? "₹", item.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* WhatsApp status Breakdown */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-100 bg-[#F8FAFC]">
            <h2 className="font-bold text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2">
              <Bot className="w-4 h-4 text-purple-500" />
              WhatsApp status
            </h2>
          </div>
          <div className="p-6 flex flex-col justify-center h-full">
             <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-sm font-bold mb-2">
                    <span className="text-slate-700">AI enabled</span>
                    <span className="text-purple-600">{enabled}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-purple-500 h-full transition-all" 
                      style={{ width: `${percentEnabled}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-2 font-medium">The assistant can reply in these chats.</p>
                </div>

                <div>
                  <div className="flex justify-between text-sm font-bold mb-2">
                    <span className="text-slate-700">AI paused</span>
                    <span className="text-amber-600">{stats.paused}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-amber-400 h-full transition-all" 
                      style={{ width: `${stats.totalChats ? 100 - percentEnabled : 0}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-2 font-medium">Check these conversations for messages awaiting a reply.</p>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
