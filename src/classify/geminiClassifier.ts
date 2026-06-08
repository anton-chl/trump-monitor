import { appConfig } from "../config.js";
import { buildClassifierUserPrompt, classifierSystemPrompt } from "./prompts.js";
import { parseModelJson } from "./parseModelJson.js";
import type { ClassificationResult } from "../types.js";

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

export async function classifyWithGemini(postText: string): Promise<ClassificationResult> {
  if (!appConfig.geminiApiKey) {
    throw new Error("GEMINI_API_KEY is required for classification");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${appConfig.geminiModel}:generateContent?key=${encodeURIComponent(appConfig.geminiApiKey)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
      },
      systemInstruction: {
        parts: [{ text: classifierSystemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: buildClassifierUserPrompt(postText) }],
        },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Gemini API failed with status ${response.status}: ${body}`);
  }

  const payload = (await response.json()) as GeminiResponse;
  const rawText = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();

  if (!rawText) {
    throw new Error("Gemini returned empty content");
  }

  return parseModelJson(rawText);
}
