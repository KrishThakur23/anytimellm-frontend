"use client";

import OrderValues from "@/components/orders/OrderValues";

import { motion } from "framer-motion";
import React from "react";
import { Loader2, RefreshCw, ShoppingBag, CalendarDays, Check, Clock, TrendingUp, Sparkles } from "lucide-react";

import type { Order } from "@/lib/api";
import { displayPhone } from "@/lib/contact";

type Status = Order["status"];
const nextSteps: Record<Status, Status[]> = {
  pending: ["confirmed", "rejected", "cancelled"], confirmed: ["preparing","cancelled"],
  preparing: ["ready","cancelled"], ready: ["completed","cancelled"],
  cancelled: [], completed: [], rejected: [],
};
const labels: Record<Status,string> = {
  confirmed: "Confirm", preparing: "Start preparing", ready: "Mark ready", completed: "Complete",
  rejected: "Reject", cancelled: "Cancel", pending: "Mark pending",
};

interface OrdersTabProps {
  orders: Order[];
  loading: boolean;
  onRefresh: () => void;
  onUpdateStatus: (orderId: string, status: Order["status"]) => void;
  updatingOrderId: string | null;
  page: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
}

export default function OrdersTab({
  orders,
  loading,
  onRefresh,
  onUpdateStatus,
  updatingOrderId,
  page,
  total,
  limit,
  onPageChange,
}: OrdersTabProps) {
  // Compute stats
  const totalCount = orders.length;
  const pendingCount = orders.filter(o => o.status === "pending").length;
  const confirmedCount = orders.filter(o => o.status === "completed").length;


  const calculateTotal = (order: Order) => {
    if (!order.details?.items) return 0;
    return order.details.items.reduce((sum, item) => sum + (item.quantity * (item.price || 0)), 0);
  };

  const values: Record<string, number> = {};
  for (const order of orders) {
    if (!["confirmed", "preparing", "ready", "completed"].includes(order.status)) continue;
    for (const item of order.details?.items ?? []) {
      if (item.price == null) continue;
      const currency = item.currency || "₹";
      values[currency] = (values[currency] ?? 0) + item.price * item.quantity;
    }
  }

  return (
    <div className="space-y-6 text-left pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-6 mb-2">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Orders
          </h1>
          <p className="font-body text-sm text-slate-500 mt-1 max-w-2xl">
            Review requests and update customers on WhatsApp. Totals cover this page.
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-all duration-200 shadow-sm"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Orders on page Card */}
        <div className="p-5 rounded-xl bg-white border border-slate-200 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Orders on page</div>
            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-slate-600" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-900">{totalCount}</div>
        </div>

        {/* Revenue Card */}
        <div className="p-5 rounded-xl bg-white border border-emerald-200 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-16 h-16 bg-emerald-50 rounded-full opacity-50 pointer-events-none"></div>
          <div className="flex items-center justify-between relative z-10">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">Confirmed value</div>
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
          </div>
          <div className="text-3xl font-bold text-emerald-700 relative z-10">
            <OrderValues values={values} />
          </div>
        </div>

        {/* Pending Card */}
        <div className="p-5 rounded-xl bg-white border border-amber-200 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-700">Requires Action</div>
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
          </div>
          <div className="text-3xl font-bold text-amber-700">{pendingCount}</div>
        </div>

        {/* Confirmed Card */}
        <div className="p-5 rounded-xl bg-white border border-slate-200 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Completed</div>
            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
              <Check className="w-4 h-4 text-slate-600" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-900">{confirmedCount}</div>
        </div>
      </div>

      {/* Orders List / Content */}
      {orders.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-slate-300 bg-white rounded-xl shadow-sm">
          <ShoppingBag className="w-10 h-10 mx-auto text-slate-300 mb-3 animate-bounce" />
          <h3 className="font-semibold text-slate-700 text-sm">No orders generated yet</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            When your AI assistant automates client checkout, orders will populate here.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-visible">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC]">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider w-[120px]">Order ID</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider w-[180px]">Date</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Customer</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Items</th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider w-[120px]">Total</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider w-[140px]">Status</th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider w-[80px]"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => {
                  const isUpdating = updatingOrderId === order.id;
                  const steps: Status[] = order.booked_for
                    ? (["pending","confirmed","cancelled"] as Status[]).filter(v => v !== order.status)
                    : nextSteps[order.status] ?? [];
                  const orderTotal = calculateTotal(order);

                  return (
                    <motion.tr
                      key={order.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-slate-50 transition-colors group"
                    >
                      {/* Order ID */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-semibold text-slate-900">
                          #{order.id.slice(0, 6).toUpperCase()}
                        </span>
                      </td>

                      {/* Date */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-slate-500">
                          {new Date(order.created_at).toLocaleDateString(undefined, {
                            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                          })}
                        </span>
                      </td>

                      {/* Customer */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-slate-900">
                            {order.customer_name || "Guest User"}
                          </span>
                          <span className="text-xs text-slate-500 font-medium">
                            {displayPhone(order.customer_phone) || "No Phone"}
                          </span>
                        </div>
                      </td>

                      {/* Items */}
                      <td className="px-6 py-4">
                        <div className="text-sm text-slate-700 min-w-[160px] max-w-[250px] break-words">
                          {order.details?.items?.map(i => `${i.quantity}× ${[i.name,i.size,i.color,i.date,i.time_slot].filter(Boolean).join(" ")}`).join(", ") || "No items"}
                        </div>
                        {order.booked_for && (
                          <div className="text-xs text-slate-600 font-medium flex items-center gap-1.5 mt-1">
                            <CalendarDays className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            {order.booked_for}
                          </div>
                        )}
                        <div className="text-[10px] text-purple-600 font-bold uppercase tracking-wider flex items-center gap-1 mt-1">
                          <Sparkles className="w-3 h-3" />
                          AI Generated
                        </div>
                      </td>

                      {/* Total */}
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <span className="text-sm font-semibold text-slate-900">
                          {order.details?.items?.some(i => i.price == null) ? "Quote needed" : (order.details?.items?.[0]?.currency || "₹") + orderTotal.toLocaleString("en-IN")}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider ${
                          ['confirmed','completed'].includes(order.status) ? 'bg-emerald-50 text-emerald-700' :
                          ['cancelled','rejected'].includes(order.status) ? 'bg-red-50 text-red-700' :
                          'bg-amber-50 text-amber-700'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            ['confirmed','completed'].includes(order.status) ? 'bg-emerald-500' :
                            ['cancelled','rejected'].includes(order.status) ? 'bg-red-500' :
                            'bg-amber-500'
                          }`} />
                          {order.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 whitespace-nowrap text-right relative">
                        {isUpdating ? <Loader2 className="inline-block size-4 animate-spin" /> :
                          <div className="flex justify-end gap-2">
                            {steps.map(step => {
                              const destructive = step === "cancelled" || step === "rejected";
                              return <button key={step} onClick={() => {
                                if (!destructive || window.confirm(labels[step]+" order #"+order.id.slice(0,6)+" and notify the customer?"))
                                  onUpdateStatus(order.id, step);
                              }} className={"rounded-lg px-3 py-2 text-xs font-semibold " + (destructive
                                ? "text-red-700 hover:bg-red-50" : "bg-emerald-700 text-white hover:bg-emerald-800")}>
                                {labels[step]}
                              </button>
                            })}
                          </div>}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
            {/* Pagination Controls */}
            {total > limit && (
              <div className="flex items-center justify-between border-t border-slate-100 bg-white px-4 py-3 sm:px-6">
                <div className="flex flex-1 justify-between sm:hidden">
                  <button
                    onClick={() => onPageChange(page - 1)}
                    disabled={page === 1}
                    className="relative inline-flex items-center rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => onPageChange(page + 1)}
                    disabled={page * limit >= total}
                    className="relative ml-3 inline-flex items-center rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
                <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs text-slate-500 font-mono">
                      Showing <span className="font-semibold text-slate-800">{(page - 1) * limit + 1}</span> to{" "}
                      <span className="font-semibold text-slate-800">{Math.min(page * limit, total)}</span> of{" "}
                      <span className="font-semibold text-slate-800">{total}</span> results
                    </p>
                  </div>
                  <div>
                    <nav className="isolate inline-flex -space-x-px rounded-md shadow-xs" aria-label="Pagination">
                      <button
                        onClick={() => onPageChange(page - 1)}
                        disabled={page === 1}
                        className="relative inline-flex items-center rounded-l-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      <span className="relative inline-flex items-center border border-slate-200 bg-slate-50/50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 font-mono">
                        Page {page} of {Math.ceil(total / limit)}
                      </span>
                      <button
                        onClick={() => onPageChange(page + 1)}
                        disabled={page * limit >= total}
                        className="relative inline-flex items-center rounded-r-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </nav>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
