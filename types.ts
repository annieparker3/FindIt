export enum ItemStatus {
  LOST = 'LOST',
  FOUND = 'FOUND',
  CLAIMED = 'CLAIMED'
}

export enum Category {
  ELECTRONICS = 'Electronics',
  CLOTHING = 'Clothing',
  BOOKS = 'Books',
  KEYS = 'Keys',
  OTHER = 'Other'
}

export interface Item {
  id: string;
  title: string;
  description: string;
  location: string;
  date: string;
  category: Category;
  status: ItemStatus;
  imageUrl?: string;
  createdBy?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
  sources?: Array<{
    title: string;
    uri: string;
  }>;
}

export interface Conversation {
  id: string;
  itemId: string;
  itemTitle: string;
  otherUser: string;
  lastMessage: string;
  updatedAt: string;
  unread: boolean;
  status: "active" | "resolved";
}

export interface NetworkSession {
  userId: string;
  displayName: string;
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  text: string;
  sender: "me" | "them";
  createdAt: string;
}

export interface DashboardStats {
  activeAlerts: number;
  returnRate: number;
  avgRecoveryMinutes: number;
  weeklyVolume: Array<{ name: string; Lost: number; Found: number }>;
  hotspots: Array<{ name: string; count: number; trend: "up" | "stable" | "down" }>;
}

export enum AIMode {
  CHAT = 'CHAT',
  SEARCH = 'SEARCH', // Grounding with Google Search
  MAPS = 'MAPS'     // Grounding with Google Maps
}