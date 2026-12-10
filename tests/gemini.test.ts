import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { AiError, embed, generateJson } from "@/lib/lab/gemini";

const sdk = vi.hoisted(() => ({
  generateContent: vi.fn(),
  embedContent: vi.fn(),
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = sdk;
  },
}));

const options = {
  schema: z.object({
    summary: z.string(),
  }),

  system: "Summarise",
  prompt: "Source",
};

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubEnv("GEMINI_MODEL", "test-model");
  vi.stubEnv("GEMINI_EMBED_MODEL", "test-embedding");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it("uses the SDK JSON schema, inline parts and validated output", async () => {
  sdk.generateContent.mockResolvedValue({
    text: '{"summary":"Done"}',
  });

  const result = await generateJson({
    ...options,

    parts: [
      {
        mimeType: "image/png",
        dataBase64: "example",
      },
    ],
  });

  expect(result.data).toEqual({
    summary: "Done",
  });

  expect(result.model).toBe("test-model");

  expect(sdk.generateContent).toHaveBeenCalledWith(
    expect.objectContaining({
      model: "test-model",

      contents: [
        {
          role: "user",

          parts: [
            {
              text: "Source",
            },
            {
              inlineData: {
                mimeType: "image/png",
                data: "example",
              },
            },
          ],
        },
      ],

      config: expect.objectContaining({
        responseMimeType: "application/json",
        responseJsonSchema: z.toJSONSchema(options.schema),
        abortSignal: expect.any(AbortSignal),
      }),
    }),
  );
});

it.each(["not json", '{"summary":12}'])(
  "rejects malformed or schema-invalid AI output: %s",
  async (text) => {
    sdk.generateContent.mockResolvedValue({
      text,
    });

    await expect(generateJson(options)).rejects.toBeInstanceOf(AiError);
  },
);

it("maps a provider rate limit without leaking the provider message", async () => {
  sdk.generateContent.mockRejectedValue({
    status: 429,
    message: "private prompt",
  });

  await expect(generateJson(options)).rejects.toMatchObject({
    code: "RATE_LIMIT",
    retryAfter: 60,
  });
});

it("aborts a generation after 30 seconds and clears the timer", async () => {
  vi.useFakeTimers();

  sdk.generateContent.mockImplementation(
    ({
      config,
    }: {
      config: {
        abortSignal: AbortSignal;
      };
    }) =>
      new Promise((_, reject) => {
        config.abortSignal.addEventListener("abort", () => reject(new Error("aborted")), {
          once: true,
        });
      }),
  );

  const pending = generateJson(options);

  const rejected = expect(pending).rejects.toMatchObject({
    code: "AI_FAILED",
  });

  await vi.advanceTimersByTimeAsync(30_000);
  await rejected;
  expect(vi.getTimerCount()).toBe(0);
});

it("returns one embedding per text in order", async () => {
  sdk.embedContent.mockResolvedValue({
    embeddings: [
      {
        values: [1, 2],
      },
      {
        values: [3, 4],
      },
    ],
  });

  expect(await embed(["one", "two"])).toEqual([
    [1, 2],
    [3, 4],
  ]);

  expect(sdk.embedContent).toHaveBeenCalledWith(
    expect.objectContaining({
      model: "test-embedding",
      contents: ["one", "two"],
    }),
  );

  expect(await embed([])).toEqual([]);
});

it("rejects missing embeddings instead of silently dropping texts", async () => {
  sdk.embedContent.mockResolvedValue({
    embeddings: [],
  });

  await expect(embed(["one"])).rejects.toMatchObject({
    code: "AI_FAILED",
  });
});
