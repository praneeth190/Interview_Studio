import { GoogleGenAI } from "@google/genai";

const models = ["gemini-3-flash-preview", "gemini-3.1-flash-lite", "gemini-flash-latest"];
const cooldown = new Map();

function retryDelay(error) {
  const seconds = error.message?.match(/"retryDelay"\s*:\s*"(\d+)s"/)?.[1];
  return Math.min(Number(seconds) || 60, 86400) * 1000;
}

export async function generateText(prompt, config) {
  const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY,
  });
  let lastError;
  for (const model of models) {
    if (cooldown.get(model) > Date.now()) continue;
    try {
      const result = await ai.models.generateContent({ model, contents: prompt, config });
      if (!result.text) throw new Error("AI returned empty response");
      return result.text;
    } catch (error) {
      if (![404, 429, 500, 502, 503, 504].includes(error.status)) throw error;
      if (error.status === 429) cooldown.set(model, Date.now() + retryDelay(error));
      lastError = error;
    }
  }
  if (models.every(model => cooldown.get(model) > Date.now())) {
    throw Object.assign(new Error("Generation limit reached"), {
      status: 429, retryAt: Math.min(...cooldown.values()),
    });
  }
  throw lastError;
}
