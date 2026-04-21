import express from "express";
import { buildStats } from "../data/store.js";

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    res.status(200).json(await buildStats());
  } catch (error) {
    next(error);
  }
});

export default router;
