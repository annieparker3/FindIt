import express from "express";
import {
  addMessage,
  ensureConversationFromItem,
  listConversations,
  listMessages,
} from "../data/store.js";

const router = express.Router();
const getUserId = (req) => String(req.headers["x-user-id"] || "").trim();

router.get("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(400).json({ error: "Missing x-user-id header." });
    }
    res.status(200).json(await listConversations(userId));
  } catch (error) {
    next(error);
  }
});

router.post("/from-item", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(400).json({ error: "Missing x-user-id header." });
    }

    const { itemId, initialMessage } = req.body || {};
    if (!itemId) {
      return res.status(400).json({ error: "itemId is required." });
    }

    const conversation = await ensureConversationFromItem({
      itemId,
      requesterUserId: userId,
    });
    if (!conversation) {
      return res.status(400).json({ error: "Cannot open conversation. The item may not have an owner, or you posted it yourself." });
    }

    if (typeof initialMessage === "string" && initialMessage.trim()) {
      await addMessage({
        conversationId: conversation.id,
        text: initialMessage,
        senderUserId: userId,
      });
    }

    return res.status(201).json(conversation);
  } catch (error) {
    next(error);
  }
});

router.get("/:conversationId/messages", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(400).json({ error: "Missing x-user-id header." });
    }
    const messages = await listMessages(req.params.conversationId, userId);
    if (!messages) {
      return res.status(404).json({ error: "Conversation not found." });
    }
    res.status(200).json(messages);
  } catch (error) {
    next(error);
  }
});

router.post("/:conversationId/messages", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(400).json({ error: "Missing x-user-id header." });
    }

    const { text } = req.body || {};
    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "text is required." });
    }

    const message = await addMessage({
      conversationId: req.params.conversationId,
      text,
      senderUserId: userId,
    });

    if (!message) {
      return res.status(404).json({ error: "Conversation not found." });
    }

    return res.status(201).json(message);
  } catch (error) {
    next(error);
  }
});

export default router;
