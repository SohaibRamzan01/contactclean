import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { ApiError } from "./types";

export class AiError extends Error {
  constructor(
    public readonly code: ApiError["error"]["code"],
    message: string,
    public readonly retryAfter?: number,
  ) {
    super(message);
    this.name = "AiError";
  }
}

export function hasKey() {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function getModel() {
  return process.env.GEMINI_MODEL ?? "gemini-flash-latest";
}

function client() {
  if (!hasKey())
    throw new AiError("NO_KEY", "Live AI is off for this demo. Try one of the samples.");

  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!,
  });
}

function failure(error: unknown): AiError {
  if (error instanceof AiError) return error;

  if (typeof error === "object" && error !== null && "status" in error && error.status === 429) {
    return new AiError("RATE_LIMIT", "The AI service is busy. Please try again in a minute.", 60);
  }

  // Never expose provider messages, which may contain submitted content.
  return new AiError(
    "AI_FAILED",
    "The AI could not complete this run. Please try again or use a sample.",
  );
}

export async function generateJson<T>({
  schema,
  system,
  prompt,
  parts = [],
  temperature = 0.2,
}: {
  schema: z.ZodType<T>;
  system: string;
  prompt: string;
  parts?: {
    mimeType: string;
    dataBase64: string;
  }[];
  temperature?: number;
}): Promise<{
  data: T;
  ms: number;
  model: string;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  const start = performance.now();
  const model = getModel();

  try {
    const response = await client().models.generateContent({
      model,

      contents: [
        {
          role: "user",

          parts: [
            {
              text: prompt,
            },
            ...parts.map(({ mimeType, dataBase64 }) => ({
              inlineData: {
                mimeType,
                data: dataBase64,
              },
            })),
          ],
        },
      ],

      config: {
        systemInstruction: system,
        temperature,
        responseMimeType: "application/json",
        responseJsonSchema: z.toJSONSchema(schema),
        abortSignal: controller.signal,
      },
    });

    const data = schema.parse(JSON.parse(response.text ?? ""));

    return {
      data,
      ms: Math.round(performance.now() - start),
      model,
    };
  } catch (error) {
    throw failure(error);
  } finally {
    clearTimeout(timeout);
  }
}

export async function embed(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);

  try {
    const response = await client().models.embedContent({
      model: process.env.GEMINI_EMBED_MODEL ?? "gemini-embedding-001",
      contents: texts,

      config: {
        abortSignal: controller.signal,
      },
    });

    const embeddings = response.embeddings;

    if (embeddings?.length !== texts.length || embeddings.some((item) => !item.values?.length)) {
      throw new AiError("AI_FAILED", "The embedding response was incomplete.");
    }

    return embeddings.map((item) => item.values!);
  } catch (error) {
    throw failure(error);
  } finally {
    clearTimeout(timeout);
  }
}
