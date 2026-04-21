import { GoogleGenAI } from "@google/genai";
import { ChatMessage } from "../types";

type Source = { title: string; uri: string };
type GroundedResponse = { text: string; sources: Source[] };
type UserLocation = { lat: number; lng: number };

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
const FRONTEND_GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";

const postJson = async <T>(path: string, body: Record<string, unknown>): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    let errorMessage = "Request failed.";
    try {
      const errorPayload = await response.json();
      errorMessage = errorPayload?.error || errorMessage;
    } catch (_err) {
      // Keep fallback message if response is not JSON.
    }
    throw new Error(errorMessage);
  }

  return response.json() as Promise<T>;
};

const parseSources = (response: any): Source[] => {
  const chunks = response?.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];

  return chunks
    .map((chunk: any) => chunk?.web)
    .filter(Boolean)
    .map((web: any) => ({
      title: web.title || "Source",
      uri: web.uri,
    }))
    .filter((source: Source) => Boolean(source.uri));
};

interface IntelligenceClient {
  chat(history: ChatMessage[], newMessage: string): Promise<string>;
  search(query: string): Promise<GroundedResponse>;
  maps(query: string, userLocation?: UserLocation): Promise<GroundedResponse>;
}

class BackendIntelligenceClient implements IntelligenceClient {
  async chat(history: ChatMessage[], newMessage: string): Promise<string> {
    const result = await postJson<{ text: string }>("/api/gemini/chat", {
      prompt: newMessage,
      history,
    });
    return result.text || "I couldn't generate a response.";
  }

  async search(query: string): Promise<GroundedResponse> {
    const result = await postJson<GroundedResponse>("/api/gemini/search", { prompt: query });
    return {
      text: result.text || "No results found.",
      sources: result.sources || [],
    };
  }

  async maps(query: string, userLocation?: UserLocation): Promise<GroundedResponse> {
    const result = await postJson<GroundedResponse>("/api/gemini/maps", {
      prompt: query,
      userLocation,
    });
    return {
      text: result.text || "No location data found.",
      sources: result.sources || [],
    };
  }
}

class FrontendGeminiClient implements IntelligenceClient {
  private readonly ai: GoogleGenAI;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  async chat(_history: ChatMessage[], newMessage: string): Promise<string> {
    const chat = this.ai.chats.create({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction:
          "You are FindIt AI, a helpful assistant for a university lost and found system.",
      },
    });

    const result = await chat.sendMessage({ message: newMessage });
    return result.text || "I couldn't generate a response.";
  }

  async search(query: string): Promise<GroundedResponse> {
    const response = await this.ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: query,
      config: { tools: [{ googleSearch: {} }] },
    });

    return {
      text: response.text || "No results found.",
      sources: parseSources(response),
    };
  }

  async maps(query: string, userLocation?: UserLocation): Promise<GroundedResponse> {
    const config: any = { tools: [{ googleMaps: {} }] };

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

    const response = await this.ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: query,
      config,
    });

    return {
      text: response.text || "No location data found.",
      sources: parseSources(response),
    };
  }
}

const intelligenceClient: IntelligenceClient = FRONTEND_GEMINI_KEY
  ? new FrontendGeminiClient(FRONTEND_GEMINI_KEY)
  : new BackendIntelligenceClient();

export const sendChatMessage = async (
  history: ChatMessage[],
  newMessage: string
): Promise<string> => {
  try {
    return await intelligenceClient.chat(history, newMessage);
  } catch (error) {
    console.error("Chat Error:", error);
    return "System malfunction. Unable to process request.";
  }
};

export const searchGrounding = async (query: string): Promise<GroundedResponse> => {
  try {
    return await intelligenceClient.search(query);
  } catch (error) {
    console.error("Search Grounding Error:", error);
    return { text: "Error accessing campus network (Search failed).", sources: [] };
  }
};

export const mapsGrounding = async (
  query: string,
  userLocation?: UserLocation
): Promise<GroundedResponse> => {
  try {
    return await intelligenceClient.maps(query, userLocation);
  } catch (error) {
    console.error("Maps Grounding Error:", error);
    return { text: "Error accessing satellite data (Maps failed).", sources: [] };
  }
};