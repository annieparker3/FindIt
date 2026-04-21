import express from "express";
import { upsertUser } from "../data/store.js";

const router = express.Router();

const getUserContext = (req) => {
  const userId = String(req.headers["x-user-id"] || "").trim();
  const displayName = String(req.headers["x-user-name"] || "Campus User").trim();
  return { userId, displayName };
};

router.post("/session", async (req, res, next) => {
  try {
    const { userId, displayName } = getUserContext(req);
    if (!userId) {
      return res.status(400).json({ error: "Missing x-user-id header." });
    }

    const user = await upsertUser(userId, displayName);
    return res.status(200).json(user);
  } catch (error) {
    next(error);
  }
});

export default router;
