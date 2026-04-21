import { Conversation, DashboardStats, DirectMessage, Item, NetworkSession } from "../types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";

const SESSION_STORAGE_KEY = "findit-network-session";

const randomId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `user-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
};

let cachedSession: NetworkSession | null = null;

export const getSession = (): NetworkSession => {
  if (cachedSession) return cachedSession;
  const stored = window.localStorage.getItem(SESSION_STORAGE_KEY);
  if (stored) {
    cachedSession = JSON.parse(stored) as NetworkSession;
    return cachedSession;
  }

  const session: NetworkSession = {
    userId: randomId(),
    displayName: `User-${Math.floor(1000 + Math.random() * 9000)}`,
  };
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  cachedSession = session;
  return session;
};

const request = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
  const session = getSession();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      "x-user-id": session.userId,
      "x-user-name": session.displayName,
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = "Request failed.";
    try {
      const payload = await response.json();
      message = payload?.error || message;
    } catch (_err) {
      // noop
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
};

export const ensureNetworkSession = async () => {
  const session = getSession();
  await request<{ id: string; displayName: string }>("/api/network/session", { method: "POST" });
  return session;
};

export const fetchItems = () => request<Item[]>("/api/items");

export const createItem = (payload: Omit<Item, "id" | "date">) =>
  request<Item>("/api/items", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const resolveItem = (itemId: string) =>
  request<Item>(`/api/items/${itemId}/claim`, { method: "PATCH" });

export const fetchConversations = () => request<Conversation[]>("/api/conversations");

export const fetchConversationMessages = (conversationId: string) =>
  request<DirectMessage[]>(`/api/conversations/${conversationId}/messages`);

export const sendConversationMessage = (conversationId: string, text: string) =>
  request<DirectMessage>(`/api/conversations/${conversationId}/messages`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });

export const openConversationForItem = (itemId: string, initialMessage?: string) =>
  request<Conversation>("/api/conversations/from-item", {
    method: "POST",
    body: JSON.stringify({
      itemId,
      initialMessage,
    }),
  });

export const fetchDashboardStats = () => request<DashboardStats>("/api/stats");
