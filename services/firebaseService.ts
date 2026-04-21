import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  serverTimestamp, 
  onSnapshot, 
  doc, 
  updateDoc,
  where,
  getDoc,
  setDoc,
  Timestamp,
  limit
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { Conversation, DashboardStats, DirectMessage, Item, ItemStatus } from "../types";

// Helper to convert Firestore Timestamp to local date string
const formatDate = (timestamp: any) => {
  if (!timestamp) return new Date().toISOString();
  return (timestamp as Timestamp).toDate().toISOString();
};

export const fetchItems = async (): Promise<Item[]> => {
  const q = query(collection(db, "items"), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => ({
    id: d.id,
    ...d.data(),
    date: 'Just now' // Simplified for now, or use a helper
  } as Item));
};

export const subscribeToItems = (callback: (items: Item[]) => void, onError?: (err: any) => void) => {
  const q = query(collection(db, "items"), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const items = snapshot.docs.map(d => ({
      id: d.id,
      ...d.data(),
      date: 'Just now'
    } as Item));
    callback(items);
  }, (err) => {
    console.error("Firestore Items Subscription Error:", err);
    onError?.(err);
  });
};

export const createItem = async (payload: Omit<Item, "id" | "date">) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Authentication required");

  const docRef = await addDoc(collection(db, "items"), {
    ...payload,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
  });
  return { id: docRef.id, ...payload };
};

export const resolveItem = async (itemId: string) => {
  const itemRef = doc(db, "items", itemId);
  await updateDoc(itemRef, {
    status: ItemStatus.CLAIMED
  });
};

export const subscribeToConversations = (callback: (convs: Conversation[]) => void, onError?: (err: any) => void) => {
  const user = auth.currentUser;
  if (!user) return () => {};

  // Find conversations where user is either owner or requester
  const q = query(
    collection(db, "conversations"),
    where("participants", "array-contains", user.uid),
    orderBy("updatedAt", "desc")
  );

  return onSnapshot(q, (snapshot) => {
    const convs = snapshot.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        itemId: data.itemId,
        itemTitle: data.itemTitle,
        otherUser: data.otherUserName || "Campus User",
        lastMessage: data.lastMessage,
        updatedAt: formatDate(data.updatedAt),
        unread: data.unreadNotifications?.[user.uid] || false,
        status: data.status,
      } as Conversation;
    });
    callback(convs);
  }, (err) => {
    console.error("Firestore Conversations Subscription Error:", err);
    onError?.(err);
  });
};

export const fetchConversationMessages = async (conversationId: string): Promise<DirectMessage[]> => {
  const q = query(
    collection(db, "conversations", conversationId, "messages"),
    orderBy("createdAt", "asc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => {
    const data = d.data();
    return {
      id: d.id,
      conversationId,
      text: data.text,
      sender: data.senderId === auth.currentUser?.uid ? "me" : "them",
      createdAt: formatDate(data.createdAt),
    } as DirectMessage;
  });
};

export const subscribeToMessages = (conversationId: string, callback: (msgs: DirectMessage[]) => void, onError?: (err: any) => void) => {
  const q = query(
    collection(db, "conversations", conversationId, "messages"),
    orderBy("createdAt", "asc")
  );
  return onSnapshot(q, (snapshot) => {
    const msgs = snapshot.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        conversationId,
        text: data.text,
        sender: data.senderId === auth.currentUser?.uid ? "me" : "them",
        createdAt: formatDate(data.createdAt),
      } as DirectMessage;
    });
    callback(msgs);
  }, (err) => {
    console.error("Firestore Messages Subscription Error:", err);
    onError?.(err);
  });
};

export const sendConversationMessage = async (conversationId: string, text: string) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");

  const msgData = {
    text,
    senderId: user.uid,
    createdAt: serverTimestamp(),
  };

  await addDoc(collection(db, "conversations", conversationId, "messages"), msgData);
  
  // Update parent conversation
  await updateDoc(doc(db, "conversations", conversationId), {
    lastMessage: text,
    updatedAt: serverTimestamp(),
  });
};

export const openConversationForItem = async (itemId: string, initialMessage?: string) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");

  const itemSnap = await getDoc(doc(db, "items", itemId));
  if (!itemSnap.exists()) throw new Error("Item not found");
  const itemData = itemSnap.data();

  if (itemData.createdBy === user.uid) throw new Error("Cannot message yourself");

  // Check for existing conversation
  const q = query(
    collection(db, "conversations"),
    where("itemId", "==", itemId),
    where("participants", "array-contains", user.uid)
  );
  const existing = await getDocs(q);
  if (!existing.empty) return { id: existing.docs[0].id, ...existing.docs[0].data() } as Conversation;

  // Create new
  const convData = {
    itemId,
    itemTitle: itemData.title,
    participants: [user.uid, itemData.createdBy],
    ownerUserId: itemData.createdBy,
    requesterUserId: user.uid,
    otherUserLegacy: itemData.createdBy, // Placeholder
    lastMessage: initialMessage || "",
    updatedAt: serverTimestamp(),
    status: "active",
  };

  const docRef = await addDoc(collection(db, "conversations"), convData);
  
  if (initialMessage) {
    await sendConversationMessage(docRef.id, initialMessage);
  }

  return { id: docRef.id, ...convData } as unknown as Conversation;
};

export const fetchDashboardStats = async (): Promise<DashboardStats> => {
  // Mocking stats for now since complex aggregations in Firestore 
  // usually require dedicated tracking logic or Cloud Functions
  return {
    activeAlerts: 12,
    returnRate: 68,
    avgRecoveryMinutes: 420,
    weeklyVolume: [
      { name: "Mon", Lost: 4, Found: 6 },
      { name: "Tue", Lost: 8, Found: 12 },
      { name: "Wed", Lost: 15, Found: 10 },
      { name: "Thu", Lost: 10, Found: 18 },
      { name: "Fri", Lost: 20, Found: 25 },
      { name: "Sat", Lost: 12, Found: 8 },
      { name: "Sun", Lost: 8, Found: 5 },
    ],
    hotspots: [
      { name: "Library", count: 24, trend: "up" },
      { name: "Main Gym", count: 18, trend: "stable" },
      { name: "Student Union", count: 15, trend: "down" },
    ],
  };
};
