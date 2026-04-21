import express from "express";
import { claimItem, createItem, listItems } from "../data/store.js";

const router = express.Router();
const getUserId = (req) => String(req.headers["x-user-id"] || "").trim();

router.get("/", async (req, res, next) => {
  try {
    res.status(200).json(await listItems());
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(400).json({ error: "Missing x-user-id header." });
    }

    const { title, description, location, category, status, imageUrl } = req.body || {};

    if (!title || !description || !location || !category || !status) {
      return res.status(400).json({
        error: "title, description, location, category, and status are required.",
      });
    }

    const item = await createItem({
      title,
      description,
      location,
      category,
      status,
      imageUrl,
      createdBy: userId,
    });
    return res.status(201).json(item);
  } catch (error) {
    next(error);
  }
});

router.patch("/:itemId/claim", async (req, res, next) => {
  try {
    const updated = await claimItem(req.params.itemId);
    if (!updated) {
      return res.status(404).json({ error: "Item not found." });
    }
    return res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
});

export default router;
