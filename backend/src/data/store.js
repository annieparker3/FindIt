import crypto from "node:crypto";
import { getDb } from "./db.js";

const nowIso = () => new Date().toISOString();

const toRelativeDate = (iso) => {
  const deltaMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(deltaMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

export const upsertUser = async (userId, displayName) => {
  const db = await getDb();
  const normalizedName = (displayName || "Campus User").trim() || "Campus User";
  const createdAt = nowIso();

  await db.run(
    `INSERT INTO users (id, display_name, created_at)
     VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET display_name = excluded.display_name`,
    [userId, normalizedName, createdAt]
  );

  return db.get(`SELECT id, display_name as displayName, created_at as createdAt FROM users WHERE id = ?`, [
    userId,
  ]);
};

export const listItems = async () => {
  const db = await getDb();
  const rows = await db.all(
    `SELECT id, title, description, location, category, status, image_url as imageUrl, created_at as createdAt,
            created_by as createdBy
     FROM items
     ORDER BY datetime(created_at) DESC`
  );
  return rows.map((item) => ({ ...item, date: toRelativeDate(item.createdAt) }));
};

export const createItem = async ({ title, description, location, category, status, imageUrl, createdBy }) => {
  const db = await getDb();
  const item = {
    id: crypto.randomUUID(),
    title: title.trim(),
    description: description.trim(),
    location: location.trim(),
    category,
    status,
    imageUrl: imageUrl || "",
    createdAt: nowIso(),
    createdBy,
  };
  await db.run(
    `INSERT INTO items (id, title, description, location, category, status, image_url, created_at, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.title,
      item.description,
      item.location,
      item.category,
      item.status,
      item.imageUrl,
      item.createdAt,
      item.createdBy,
    ]
  );
  return { ...item, date: "Just now" };
};

export const claimItem = async (itemId) => {
  const db = await getDb();
  const now = nowIso();
  const result = await db.run(`UPDATE items SET status = 'CLAIMED' WHERE id = ?`, [itemId]);
  if (!result.changes) return null;

  await db.run(
    `UPDATE conversations SET status = 'resolved', updated_at = ? WHERE item_id = ?`,
    [now, itemId]
  );

  const target = await db.get(
    `SELECT id, title, description, location, category, status, image_url as imageUrl, created_at as createdAt
     FROM items WHERE id = ?`,
    [itemId]
  );
  return { ...target, date: toRelativeDate(target.createdAt) };
};

export const listConversations = async (userId) => {
  const db = await getDb();
  return db.all(
    `SELECT c.id,
            c.item_id as itemId,
            COALESCE(i.title, c.item_title) as itemTitle,
            CASE
              WHEN c.owner_user_id = ? THEN COALESCE(requester.display_name, c.other_user)
              ELSE COALESCE(owner.display_name, c.other_user)
            END as otherUser,
            c.last_message as lastMessage,
            c.updated_at as updatedAt,
            CASE WHEN latest.sender_user_id IS NOT NULL AND latest.sender_user_id != ? THEN 1 ELSE 0 END as unread,
            c.status as status
     FROM conversations c
     LEFT JOIN items i ON i.id = c.item_id
     LEFT JOIN users owner ON owner.id = c.owner_user_id
     LEFT JOIN users requester ON requester.id = c.requester_user_id
     LEFT JOIN messages latest ON latest.id = (
       SELECT m.id
       FROM messages m
       WHERE m.conversation_id = c.id
       ORDER BY datetime(m.created_at) DESC
       LIMIT 1
     )
     WHERE c.owner_user_id = ? OR c.requester_user_id = ?
     ORDER BY datetime(c.updated_at) DESC`
    ,
    [userId, userId, userId, userId]
  );
};

export const ensureConversationFromItem = async ({ itemId, requesterUserId }) => {
  const db = await getDb();

  const item = await db.get(
    `SELECT id, title, created_by as createdBy FROM items WHERE id = ?`,
    [itemId]
  );
  if (!item) return null;
  if (!item.createdBy) return null;

  // Prevent messaging yourself
  if (item.createdBy === requesterUserId) {
    return null;
  }

  // Check if these two users already have a conversation for this item
  const existing = await db.get(
    `SELECT id, item_id as itemId, item_title as itemTitle, other_user as otherUser,
            owner_user_id as ownerUserId, requester_user_id as requesterUserId,
            last_message as lastMessage, updated_at as updatedAt, unread, status
     FROM conversations WHERE item_id = ? AND requester_user_id = ?`,
    [itemId, requesterUserId]
  );
  if (existing) return existing;

  // Resolve display names for both parties
  const requesterUser = await db.get(`SELECT display_name FROM users WHERE id = ?`, [requesterUserId]);
  const ownerUser = await db.get(`SELECT display_name FROM users WHERE id = ?`, [item.createdBy]);
  const requesterName = requesterUser?.display_name || "Campus User";
  const ownerName = ownerUser?.display_name || "Campus User";

  const conversation = {
    id: crypto.randomUUID(),
    itemId,
    itemTitle: item.title,
    otherUser: requesterName, // Owner sees the requester's name
    ownerUserId: item.createdBy,
    requesterUserId,
    lastMessage: "",
    updatedAt: nowIso(),
    unread: false,
    status: "active",
  };
  await db.run(
    `INSERT INTO conversations (
       id, item_id, item_title, other_user, owner_user_id, requester_user_id, last_message, updated_at, unread, status
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      conversation.id,
      conversation.itemId,
      conversation.itemTitle,
      conversation.otherUser,
      conversation.ownerUserId,
      conversation.requesterUserId,
      conversation.lastMessage,
      conversation.updatedAt,
      0,
      conversation.status,
    ]
  );

  // Return with the owner's name as otherUser (from the requester's perspective)
  return { ...conversation, otherUser: ownerName };
};

export const listMessages = async (conversationId, userId) => {
  const db = await getDb();
  const conversation = await db.get(
    `SELECT owner_user_id as ownerUserId, requester_user_id as requesterUserId
     FROM conversations WHERE id = ?`,
    [conversationId]
  );
  if (!conversation) return null;
  if (conversation.ownerUserId !== userId && conversation.requesterUserId !== userId) return null;

  const messages = await db.all(
    `SELECT id, conversation_id as conversationId, text, sender_user_id as senderUserId, created_at as createdAt
     FROM messages WHERE conversation_id = ?
     ORDER BY datetime(created_at) ASC`,
    [conversationId]
  );

  return messages.map((message) => ({
    ...message,
    sender: message.senderUserId === userId ? "me" : "them",
  }));
};

export const addMessage = async ({ conversationId, text, senderUserId }) => {
  const db = await getDb();
  const conversation = await db.get(
    `SELECT id, owner_user_id as ownerUserId, requester_user_id as requesterUserId
     FROM conversations WHERE id = ?`,
    [conversationId]
  );
  if (!conversation) return null;
  if (conversation.ownerUserId !== senderUserId && conversation.requesterUserId !== senderUserId) {
    return null;
  }

  const message = {
    id: crypto.randomUUID(),
    conversationId,
    text: text.trim(),
    senderUserId,
    createdAt: nowIso(),
  };

  await db.run(
    `INSERT INTO messages (id, conversation_id, text, sender, sender_user_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [message.id, message.conversationId, message.text, "user", message.senderUserId, message.createdAt]
  );
  await db.run(
    `UPDATE conversations SET last_message = ?, updated_at = ?, unread = ? WHERE id = ?`,
    [message.text, message.createdAt, 1, conversationId]
  );

  return {
    id: message.id,
    conversationId: message.conversationId,
    text: message.text,
    sender: "me",
    createdAt: message.createdAt,
  };
};

export const buildStats = async () => {
  const db = await getDb();
  const items = await db.all(`SELECT id, location, status, created_at as createdAt FROM items`);
  const conversations = await db.all(
    `SELECT item_id as itemId, status, updated_at as updatedAt FROM conversations`
  );

  const activeAlerts = items.filter((item) => item.status !== "CLAIMED").length;
  const claimed = items.filter((item) => item.status === "CLAIMED").length;
  const returnRate = items.length === 0 ? 0 : Math.round((claimed / items.length) * 100);

  const claimedDurations = items
    .filter((item) => item.status === "CLAIMED")
    .map((item) => {
      const createdAt = new Date(item.createdAt).getTime();
      const resolvedConv = conversations.find(
        (conv) => conv.itemId === item.id && conv.status === "resolved"
      );
      if (!resolvedConv) return null;
      return Math.max(
        1,
        Math.round((new Date(resolvedConv.updatedAt).getTime() - createdAt) / 60000)
      );
    })
    .filter(Boolean);

  const avgRecoveryMinutes =
    claimedDurations.length === 0
      ? 0
      : Math.round(claimedDurations.reduce((sum, val) => sum + val, 0) / claimedDurations.length);

  const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const weeklyVolume = dayLabels.map((name) => ({ name, Lost: 0, Found: 0 }));

  items.forEach((item) => {
    const day = new Date(item.createdAt).getDay();
    if (item.status === "LOST") weeklyVolume[day].Lost += 1;
    if (item.status === "FOUND") weeklyVolume[day].Found += 1;
    if (item.status === "CLAIMED") weeklyVolume[day].Found += 1;
  });

  const locationCounts = items.reduce((acc, item) => {
    const key = item.location || "Unknown";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const hotspots = Object.entries(locationCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({
      name,
      count,
      trend: "stable",
    }));

  return {
    activeAlerts,
    returnRate,
    avgRecoveryMinutes,
    weeklyVolume,
    hotspots,
  };
};
