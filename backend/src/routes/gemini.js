import express from "express";
import { validateMapsBody, validatePromptBody } from "../middleware/validate.js";
import { getGeminiClient } from "../utils/geminiClient.js";

const router = express.Router();

const parseSources = (response) => {
  const chunks = response?.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];

  return chunks
    .map((chunk) => chunk?.web)
    .filter(Boolean)
    .map((web) => ({
      title: web.title || "Source",
      uri: web.uri,
    }))
    .filter((source) => typeof source.uri === "string" && source.uri.length > 0);
};

router.post("/chat", validatePromptBody, async (req, res, next) => {
  try {
    const { prompt } = req.body;
    const ai = getGeminiClient();

    const chat = ai.chats.create({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction:
          "You are FindIt AI, a helpful assistant for a university lost and found system.",
      },
    });

    const result = await chat.sendMessage({ message: prompt });
    res.status(200).json({ text: result.text || "No response generated." });
  } catch (error) {
    next(error);
  }
});

router.post("/search", validatePromptBody, async (req, res, next) => {
  try {
    const { prompt } = req.body;
    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { tools: [{ googleSearch: {} }] },
    });

    res.status(200).json({
      text: response.text || "No results found.",
      sources: parseSources(response),
    });
  } catch (error) {
    next(error);
  }
});

router.post("/maps", validateMapsBody, async (req, res, next) => {
  try {
    const { prompt, userLocation } = req.body;
    const ai = getGeminiClient();

    const config = { tools: [{ googleMaps: {} }] };
    if (userLocation) {
      config.toolConfig = {
        retrievalConfig: {
          latLng: {
            latitude: userLocation.lat,
            longitude: userLocation.lng,
          },
        },
      };
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config,
    });

    res.status(200).json({
      text: response.text || "No location data found.",
      sources: parseSources(response),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
