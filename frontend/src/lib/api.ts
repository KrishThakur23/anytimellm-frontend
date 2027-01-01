export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

export interface Business {
  id: string;
  name: string;
  api_settings: {
    system_prompt?: string;
    [key: string]: any;
  };
  business_type?: string;
  onboarding_status: string;
  created_at: string;
}

export interface CatalogItem {
  id?: string;
  category?: string;
  name: string;
  description?: string;
  price?: number;
  attributes?: Record<string, any>;
  is_available?: boolean;
  created_at?: string;
}

export interface DocumentInfo {
  id: string;
  file_name: string;
  file_type: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  summary?: string;
  file_size?: number | null; // missing when there is no file that could be sent, as with web pages
  is_shared?: boolean; // the assistant may send the file to customers
  created_at: string;
}

export interface ChatMessage {
  sender: 'customer' | 'agent';
  content: string;
  created_at: string;
  attachments?: { name: string; url: string }[];
}

export interface Order {
  id: string;
  business_id: string;
  customer_id: string;
  details: {
    items: {
      name: string;
      quantity: number;
      currency?: string; size?: string; color?: string; date?: string; time_slot?: string;
      price?: number;
    }[];
  };
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled' | 'rejected';
  created_at: string;
  customer_name?: string;
  customer_phone?: string;
  booked_for?: string | null; // the time, for an order that is a booking in the calendar
  notification_error?: string | null; // set when a status change was saved but the customer couldn't be told
}

export type MetaConfig = { enabled: false; staging?: boolean } | {
  enabled: true; staging?: boolean; appId: string; configId: string; version: string; signupVersion: "v4" | "v5";
};

export interface WhatsAppLink {
  provider?: "meta";
  diagnostic?: string | null;
  status: "unlinked" | "linked" | "stopped";
  phone: string | null;
  name: string | null;
}

/** Opening times by weekday ("mon" to "sun"), as pairs like ["10:00", "20:00"]. A missing day is closed. */
export type Hours = Record<string, [string, string][]>;

export interface Bookable {
  id: string;
  name: string;
  details: string | null;
  hours: Hours | null; // null means the business's hours
}

export interface CalendarSettings {
  timezone: string;
  hours: Hours;
  closed_dates: string[];
  appointment_minutes: number;
  bookables: Bookable[];
  services: { id: string; name: string; minutes: number | null }[];
  feed: {
    linked: boolean;
    name: string | null;
    synced_at: string | null;
    error: string | null;
    default_places: number | null; // null means customers can't book
    class_places: Record<string, number>;
    classes: string[];
  };
}

/** Calendar times are the business's own clock time, so they have no zone. */
export interface CalendarBooking {
  id: string;
  order_id: string | null; // null for time the owner took
  bookable_id: string | null;
  starts_at: string;
  ends_at: string;
  people: number;
  title: string;
  customer_name: string | null;
  customer_phone: string | null;
}

export interface CalendarDay {
  date: string;
  today: string;
  closed: boolean;
  bookables: {
    id: string;
    name: string;
    details: string | null;
    open: { starts_at: string; ends_at: string }[];
    bookings: CalendarBooking[];
  }[];
  classes: {
    id: string;
    title: string;
    location: string | null;
    starts_at: string;
    ends_at: string;
    all_day: boolean;
    is_removed: boolean;
    places: number | null;
    taken: number;
    bookings: CalendarBooking[];
  }[];
}

export interface LeadContact {
  id: string;
  name: string;
  phone: string;
  min_value: number;
}

export interface Lead {
  id: string;
  interest: string;
  value: number | null;
  status: 'new' | 'contacted' | 'won' | 'lost';
  follow_up_on: string | null;
  notes: string | null;
  customer_name: string | null;
  customer_phone: string;
  assigned_name: string | null;
  alerted_at: string | null;
  alert_error: string | null;
  is_alert_waiting: boolean;
  created_at: string;
}

export interface Message {
  delivery_failed?: boolean | null;
  id: string;
  conversation_id: string;
  sender: 'customer' | 'agent';
  content: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  business_id: string;
  customer_id: string;
  channel: string;
  status: string;
  created_at: string;
  customer_name?: string;
  customer_phone?: string;
  last_message_content?: string;
  messages: Message[];
  has_older?: boolean;
  is_ai_paused: boolean;
  ai_pause_reason?: string | null;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

// A dashboard rendered for one login must never submit edits under another.
let dashboardToken: string | undefined;

export function bindDashboardSession(token: string) {
  dashboardToken = token;
  return () => {
    if (dashboardToken === token) dashboardToken = undefined;
  };
}
function getHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extraHeaders };
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("anytimellm-token");
    if (dashboardToken && dashboardToken !== token) {
      throw new Error("Your login changed. Reload the dashboard.");
    }
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }
  return headers;
}

/** Calls the API and throws an Error with a message that can be shown. */
async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BACKEND_URL}${path}`, {
      method,
      headers: getHeaders(body === undefined ? {} : { "Content-Type": "application/json" }),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }
  if (!res.ok) {
    const { detail } = await res.json().catch(() => ({ detail: null }));
    // Validation errors come as a list, with the reason in "msg".
    const message = Array.isArray(detail) ? detail[0]?.msg?.replace(/^Value error, /, "") : detail;
    throw new Error(message || "Something went wrong. Try again.");
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

async function requestWhatsAppLink(method: string, path = ""): Promise<WhatsAppLink> {
  const res = await fetch(`${BACKEND_URL}/api/integrations/whatsapp${path}`, {
    method,
    headers: getHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Couldn't reach WhatsApp linking. Try again in a minute.");
  }
  return res.json();
}

export type PayUState = {
  check_only?: boolean;
  workspace_locked?: boolean;
  active_until?: string | null;
  can_checkout?: boolean;
  enabled: boolean;
  environment?: "live" | "test";
  business_id?: string;
  payment?: {
    status: "paid" | "pending" | "failed" | "review" | "expired";
    txnid: string;
    plan: string;
    months: number;
    amount: number;
  };
};

export type AlertRow = { name?: string; id: string; minutes: number; stage: number; items: Order["details"]["items"] };
export type AlertFeed = {business: string; total: number; rows: AlertRow[]; key: string | null; email: boolean};

export const api = {
  orderAlerts: () => request<AlertFeed>("GET", "/api/order-alerts"),
  subscribeOrders: (subscription: PushSubscription) => request("POST", "/api/order-alerts", subscription.toJSON()),
  unsubscribeOrders: (endpoint: string) => request("POST", "/api/order-alerts/remove", {endpoint}),
  paymentState(txnid?: string) {
    return request<PayUState>("GET", "/api/billing/payu" + (txnid ? "?txnid=" + encodeURIComponent(txnid) : ""));
  },

  beginPayment(payload: {business_id: string; plan_type: string; months: number; firstname: string; phone: string}) {
    return request<{action: string; fields: Record<string, string>}>("POST", "/api/billing/payu/checkout", payload);
  },


  // Authentication methods
  async loginWithGoogle(credential: string, businessName?: string): Promise<{ is_registered: boolean, access_token?: string, business_id?: string }> {
    const res = await fetch(`${BACKEND_URL}/api/auth/google`, {
      credentials: "include",
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential, business_name: businessName }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Google authentication failed.");
    }
    const data = await res.json();
    if (data.is_registered && data.access_token && data.business_id) {
      if (typeof window !== "undefined") {
        localStorage.setItem("anytimellm-token", data.access_token);
        localStorage.setItem("anytimellm-active-business-id", data.business_id);
      }
    }
    return data;
  },

  async login(email: string, password: string): Promise<{ access_token: string, business_id: string }> {
    const res = await fetch(`${BACKEND_URL}/api/auth/login`, {
      credentials: "include",
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Invalid email or password.");
    }
    const data = await res.json();
    if (typeof window !== "undefined") {
      localStorage.setItem("anytimellm-token", data.access_token);
      localStorage.setItem("anytimellm-active-business-id", data.business_id);
    }
    return data;
  },

  async register(businessName: string, email: string, password: string): Promise<{ access_token: string, business_id: string }> {
    const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
      credentials: "include",
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ business_name: businessName, email, password }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Registration failed.");
    }
    const data = await res.json();
    if (typeof window !== "undefined") {
      localStorage.setItem("anytimellm-token", data.access_token);
      localStorage.setItem("anytimellm-active-business-id", data.business_id);
    }
    return data;
  },

  async getMe(): Promise<any> {
    const res = await fetch(`${BACKEND_URL}/api/auth/me`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Unauthorized");
    return res.json();
  },

  async getMyBusiness(): Promise<Business> {
    const res = await fetch(`${BACKEND_URL}/api/auth/business`, {
      headers: getHeaders(),
    });
    if (res.status === 402) {
      window.location.replace("/pricing?trial=ended");
      throw new Error("Trial expired");
    }
    if (!res.ok) throw new Error("Failed to fetch business details.");
    return res.json();
  },

  // Secured Operator API methods
  async getBusiness(id: string): Promise<Business> {
    const res = await fetch(`${BACKEND_URL}/api/businesses/${id}`, {
      headers: getHeaders(),
    });
    if (res.status === 402) {
      window.location.replace("/pricing?trial=ended");
      throw new Error("Trial expired");
    }
    if (!res.ok) throw new Error("Failed to fetch business details.");
    return res.json();
  },

  async uploadFile(businessId: string, file: File, businessName?: string, businessType?: string): Promise<DocumentInfo> {
    const formData = new FormData();
    formData.append("business_id", businessId);
    formData.append("file", file);
    if (businessName) formData.append("business_name", businessName);
    if (businessType) formData.append("business_type", businessType);

    const res = await fetch(`${BACKEND_URL}/api/ingest/file`, {
      method: "POST",
      body: formData,
      headers: getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Failed to upload and parse file.");
    }
    return res.json();
  },

  async crawlUrl(businessId: string, url: string): Promise<DocumentInfo> {
    const formData = new FormData();
    formData.append("business_id", businessId);
    formData.append("url", url);

    const res = await fetch(`${BACKEND_URL}/api/ingest/url`, {
      method: "POST",
      body: formData,
      headers: getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Failed crawling URL.");
    }
    return res.json();
  },

  async getDocuments(businessId: string, page: number = 1, limit: number = 10): Promise<PaginatedResponse<DocumentInfo>> {
    const res = await fetch(`${BACKEND_URL}/api/ingest/${businessId}?page=${page}&limit=${limit}`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to list business documents.");
    return res.json();
  },

  async deleteDocument(businessId: string, documentId: string): Promise<void> {
    const res = await fetch(`${BACKEND_URL}/api/ingest/${businessId}/documents/${documentId}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Failed to delete document.");
    }
  },

  async getSubscription(businessId: string): Promise<any> {
    const res = await fetch(`${BACKEND_URL}/api/billing/subscription/${businessId}`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch subscription details.");
    return res.json();
  },

  async getDashboardStats(businessId: string): Promise<{
    unread_conversations: number;
    pending_orders: number;
    failed_responses: number;
    followups_due: number;
    revenue_today: number;
    order_values_today?: Record<string, number>;
    orders_count: number;
    chats_count: number;
    ai_resolution_rate: number | null;
  }> {
    const res = await fetch(`${BACKEND_URL}/api/businesses/${businessId}/stats`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch dashboard stats.");
    return res.json();
  },

  async addCatalogItem(businessId: string, item: CatalogItem): Promise<CatalogItem> {
    const res = await fetch(`${BACKEND_URL}/api/businesses/${businessId}/catalog`, {
      method: "POST",
      headers: getHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(item),
    });
    if (!res.ok) throw new Error("Failed to register catalog item.");
    return res.json();
  },

  async getCatalog(businessId: string, page: number = 1, limit: number = 10): Promise<PaginatedResponse<CatalogItem>> {
    const res = await fetch(`${BACKEND_URL}/api/businesses/${businessId}/catalog?page=${page}&limit=${limit}`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch catalog list.");
    return res.json();
  },

  // Public Agent endpoint (Anonymous Web widget) - doesn't need Bearer headers
  async chatWithAgent(businessId: string, content: string, sessionToken?: string): Promise<ChatMessage & { session_token: string }> {
    const res = await fetch(`${BACKEND_URL}/api/chat/${businessId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, session_token: sessionToken }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Failed calling agent api.");
    }
    return res.json();
  },

  async getOrders(businessId: string, page: number = 1, limit: number = 10): Promise<PaginatedResponse<Order>> {
    const res = await fetch(`${BACKEND_URL}/api/businesses/${businessId}/orders?page=${page}&limit=${limit}`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch orders list.");
    return res.json();
  },

  async updateOrderStatus(businessId: string, orderId: string, status: string): Promise<Order> {
    const res = await fetch(`${BACKEND_URL}/api/businesses/${businessId}/orders/${orderId}`, {
      method: "PATCH",
      headers: getHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Failed to update order status.");
    }
    return res.json();
  },

  async getChats(businessId: string, page: number = 1, limit: number = 10): Promise<PaginatedResponse<Conversation>> {
    const res = await fetch(`${BACKEND_URL}/api/businesses/${businessId}/chats?page=${page}&limit=${limit}`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch WhatsApp chats.");
    return res.json();
  },

  getAnalytics(businessId: string) {
    return request<{
      orderValues?: Record<string, number>;
      revenue: number; orderCount: number; totalChats: number; paused: number;
      topItems: {name: string; currency?: string; revenue: number; quantity: number}[];
    }>("GET", `/api/businesses/${businessId}/analytics`);
  },

  getOlderMessages(businessId: string, conversationId: string, before: string) {
    return request<{messages: Message[]; has_older: boolean}>("GET",
      `/api/businesses/${businessId}/chats/${conversationId}/history?before=${encodeURIComponent(before)}`);
  },

  async sendChatMessage(businessId: string, conversationId: string, content: string): Promise<Message> {
    const res = await fetch(`${BACKEND_URL}/api/businesses/${businessId}/chats/${conversationId}/messages`, {
      method: "POST",
      headers: getHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ content }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Failed to send chat reply message.");
    }
    return res.json();
  },

  async initiateChat(businessId: string, phoneNumber: string, message: string, customerName?: string): Promise<Conversation> {
    const res = await fetch(`${BACKEND_URL}/api/businesses/${businessId}/chats/initiate`, {
      method: "POST",
      headers: getHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ phone_number: phoneNumber, message, customer_name: customerName }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Failed to initiate chat.");
    }
    return res.json();
  },

  async updateChatSettings(businessId: string, conversationId: string, settings: { is_ai_paused?: boolean; status?: string; }): Promise<Conversation> {
    const res = await fetch(`${BACKEND_URL}/api/businesses/${businessId}/chats/${conversationId}`, {
      method: "PATCH",
      headers: getHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(settings),
    });
    if (!res.ok) throw new Error("Failed to update conversation settings.");
    return res.json();
  },

  async startOnboarding(businessType: string): Promise<any> {
    const res = await fetch(`${BACKEND_URL}/api/onboarding/start`, {
      method: "POST",
      headers: getHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ business_type: businessType }),
    });
    if (!res.ok) throw new Error("Failed to start onboarding.");
    return res.json();
  },

  async sendOnboardingChatMessage(message: string): Promise<any> {
    const res = await fetch(`${BACKEND_URL}/api/onboarding/chat`, {
      method: "POST",
      headers: getHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ message }),
    });
    if (!res.ok) throw new Error("Failed to send onboarding chat message.");
    return res.json();
  },

  updateBusinessSettings: (businessId: string, settings: Record<string, unknown>) =>
    request<Business>("PATCH", `/api/businesses/${businessId}/settings`, settings),

  getMetaConfig: () => request<MetaConfig>("GET", "/api/integrations/whatsapp/meta/config"),
  finishMetaSignup: (code: string, waba_id: string, phone_number_id: string) =>
    request<WhatsAppLink>("POST", "/api/integrations/whatsapp/meta", { code, waba_id, phone_number_id }),

  async getWhatsAppLink(): Promise<WhatsAppLink> {
    return requestWhatsAppLink("GET");
  },

  async unlinkWhatsApp(): Promise<WhatsAppLink> {
    return requestWhatsAppLink("DELETE");
  },

  async shareDocument(businessId: string, documentId: string, isShared: boolean): Promise<DocumentInfo> {
    return request("PATCH", `/api/ingest/${businessId}/documents/${documentId}`, { is_shared: isShared });
  },

  getCalendarSettings: () => request<CalendarSettings>("GET", "/api/calendar/settings"),
  saveCalendarSettings: (
    settings: Pick<CalendarSettings, "timezone" | "hours" | "closed_dates" | "appointment_minutes">
  ) => request<CalendarSettings>("PUT", "/api/calendar/settings", settings),
  addBookable: (bookable: Omit<Bookable, "id">) => request<Bookable>("POST", "/api/calendar/bookables", bookable),
  saveBookable: ({ id, ...bookable }: Bookable) => request<Bookable>("PUT", `/api/calendar/bookables/${id}`, bookable),
  removeBookable: (id: string) => request<void>("DELETE", `/api/calendar/bookables/${id}`),
  setServiceMinutes: (id: string, minutes: number | null) =>
    request<{ minutes: number | null }>("PUT", `/api/calendar/services/${id}`, { minutes }),
  getCalendarDay: (date?: string) => request<CalendarDay>("GET", `/api/calendar/day${date ? `?date=${date}` : ""}`),
  takeTime: (time: { bookable_id: string; starts_at: string; ends_at: string; note: string }) =>
    request<CalendarBooking>("POST", "/api/calendar/bookings", time),
  freeUpTime: (id: string) => request<void>("DELETE", `/api/calendar/bookings/${id}`),
  linkClassCalendar: (link: string) => request<CalendarSettings>("PUT", "/api/calendar/feed", { link }),
  syncClassCalendar: () => request<CalendarSettings>("POST", "/api/calendar/feed/sync"),
  unlinkClassCalendar: () => request<CalendarSettings>("DELETE", "/api/calendar/feed"),
  saveClassPlaces: (places: Pick<CalendarSettings["feed"], "default_places" | "class_places">) =>
    request<CalendarSettings>("PUT", "/api/calendar/feed/places", places),

  getLeads: (page: number, limit: number, filters: { stage: string; sort: string; q: string }) => {
    const query = new URLSearchParams({ ...filters, page: String(page), limit: String(limit) });
    return request<{ items: Lead[]; total: number; counts: Record<string, number>; open_value: number; business_today: string }>(
      "GET", `/api/leads?${query}`
    );
  },
  updateLead: (id: string, changes: Partial<Pick<Lead, "status" | "follow_up_on" | "notes">>) =>
    request<Lead>("PATCH", `/api/leads/${id}`, changes),
  assignLead: (id: string, contactId: string) => request<Lead>("POST", `/api/leads/${id}/assign/${contactId}`),
  getLeadContacts: () => request<LeadContact[]>("GET", "/api/leads/contacts"),
  addLeadContact: (contact: Omit<LeadContact, "id">) => request<LeadContact>("POST", "/api/leads/contacts", contact),
  removeLeadContact: (id: string) => request<void>("DELETE", `/api/leads/contacts/${id}`),

  async logout() {
    await fetch(`${BACKEND_URL}/api/auth/logout`, {
      method: "POST", headers: getHeaders(), credentials: "include", keepalive: true,
    });
  },
};
export type CustomerRow = {
  id: string;
  name: string | null;
  phone: string | null;
  orders: number;
  allowed: boolean | null;
  recorded: string | null;
  source: string | null;
  interest: string | null;
  stage: string | null;
};
export type CampaignDraft = {
  name: string;
  message: string;
  interest: string;
  segment: string;
  automatic: boolean;
  enabled: boolean;
};
export type SavedCampaign = CampaignDraft & { id: string };
export type Opportunity = "due" | "inactive" | "recovery" | "overview";
export const customers = {
  opportunities: () => request<{
    due: number; valued: number; amount: number;
    people: number; replies: number; buyers: number;
    groups: Partial<Record<"inactive" | "recovery", {matched:number; eligible:number}>>;
  }>("GET", "/api/customers/opportunities"),
  overview: () =>
    request<{
      total: number;
      buyers: number;
      open: number;
      subscribers: number;
    }>("GET", "/api/customers/overview"),
  list: (filters: Record<string, string>) =>
    request<{ items: CustomerRow[]; total: number; manage: boolean }>(
      "GET",
      "/api/customers?" + new URLSearchParams(filters),
    ),
  unsubscribe: (id: string) =>
    request("POST", "/api/customers/" + id + "/unsubscribe"),
  campaigns: () => request<SavedCampaign[]>("GET", "/api/customers/campaigns"),
  save: (draft: CampaignDraft, id?: string) =>
    request<SavedCampaign>(
      id ? "PUT" : "POST",
      "/api/customers/campaigns" + (id ? "/" + id : ""),
      draft,
    ),
  remove: (id: string) => request("DELETE", "/api/customers/campaigns/" + id),
  audience: (segment: string, interest: string) =>
    request<{ matched: number; eligible: number; sample: string[] }>(
      "GET",
      "/api/customers/audience?" + new URLSearchParams({ segment, interest }),
    ),
};
