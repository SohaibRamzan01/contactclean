import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { handleRun } from "@/lib/lab/api";
import { AiError, generateJson, hasKey } from "@/lib/lab/gemini";
import { rateLimit } from "@/lib/lab/rate-limit";
import { POST } from "@/app/api/run/route";

vi.mock("@/lib/lab/gemini", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/lab/gemini")>()),
  hasKey: vi.fn(),
  generateJson: vi.fn(),
}));

vi.mock("@/lib/lab/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/lab/rate-limit")>()),
  rateLimit: vi.fn(),
}));

const input = z.object({
  text: z.string().min(1),
});

const run = vi.fn(async () => ({
  summary: "ok",
}));

function request(body: string, headers?: Record<string, string>) {
  return new Request("http://localhost/api/run", {
    method: "POST",
    body,
    headers,
  });
}

beforeEach(() => {
  vi.mocked(hasKey).mockReturnValue(true);

  vi.mocked(rateLimit).mockReturnValue({
    ok: true,
  });
});

describe("API error mapping", () => {
  it("returns NO_KEY 503 without invoking AI", async () => {
    vi.mocked(hasKey).mockReturnValue(false);

    const response = await handleRun({
      req: request('{"text":"hello"}'),
      input,
      run,
    });

    expect(response.status).toBe(503);

    expect((await response.json()).error).toEqual({
      code: "NO_KEY",
      message: "Live AI is off for this demo. Try one of the samples.",
    });

    expect(run).not.toHaveBeenCalled();
    expect(generateJson).not.toHaveBeenCalled();
  });

  it.each<Record<string, string>>([
    {},
    {
      "content-length": "1000",
    },
  ])("returns TOO_LARGE 413 for actual or declared size", async (headers) => {
    const response = await handleRun({
      req: request("x".repeat(100), headers),
      input,
      maxBytes: 30,
      run,
    });

    expect(response.status).toBe(413);
    expect((await response.json()).error.code).toBe("TOO_LARGE");
    expect(run).not.toHaveBeenCalled();
  });

  it("counts UTF-8 bytes rather than JavaScript characters", async () => {
    const response = await handleRun({
      req: request(
        JSON.stringify({
          text: "é".repeat(10),
        }),
      ),

      input,
      maxBytes: 25,
      run,
    });

    expect(response.status).toBe(413);
  });

  it.each(['{"text":3}', "not json", '{"text":""}'])(
    "returns BAD_INPUT 400 for %s",
    async (body) => {
      const response = await handleRun({
        req: request(body),
        input,
        run,
      });

      expect(response.status).toBe(400);
      expect((await response.json()).error.code).toBe("BAD_INPUT");
    },
  );

  it("returns a rate limit and HTTP Retry-After", async () => {
    vi.mocked(rateLimit).mockReturnValue({
      ok: false,
      retryAfter: 42,
    });

    const response = await handleRun({
      req: request("{}"),
      input,
      run,
    });

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("42");
    expect((await response.json()).error.retryAfter).toBe(42);
  });

  it("does not expose unexpected exception details", async () => {
    const response = await handleRun({
      req: request('{"text":"hello"}'),
      input,

      run: async () => {
        throw new Error("private input");
      },
    });

    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("private input");
  });

  it("maps typed AI failures", async () => {
    const response = await handleRun({
      req: request('{"text":"hello"}'),
      input,

      run: async () => {
        throw new AiError("AI_FAILED", "Please retry.");
      },
    });

    expect(response.status).toBe(502);
    expect((await response.json()).error.code).toBe("AI_FAILED");
  });

  it("enriches company domains in a single mocked AI call with validated output", async () => {
    vi.mocked(generateJson).mockResolvedValue({
      data: {
        companies: [
          {
            domain: "brightforge.example",
            displayName: "Brightforge",
            industry: "Manufacturing",
            size: "unknown",
            confidence: "low",
          },
        ],
      },

      model: "mock",
      ms: 25,
    });

    const response = await POST(
      request(
        JSON.stringify({
          domains: [{ domain: "brightforge.example", companyName: "Brightforge" }],
        }),
      ),
    );
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.mode).toBe("live");

    expect(result.output).toEqual({
      companies: [
        {
          domain: "brightforge.example",
          displayName: "Brightforge",
          industry: "Manufacturing",
          size: "unknown",
          confidence: "low",
        },
      ],
    });

    expect(result.steps.map((step: { label: string }) => step.label)).toEqual([
      "Enrich companies",
      "Validate inferences",
    ]);

    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(generateJson).toHaveBeenCalledTimes(1);
    expect(vi.mocked(generateJson).mock.calls[0][0].prompt).not.toContain("email");
  });

  it.each([
    { domains: Array.from({ length: 41 }, (_, i) => ({ domain: `company${i}.example` })) },
    { domains: [{ domain: "gmail.com" }] },
    { domains: [{ domain: "invalid domain" }] },
    { domains: [{ domain: "brightforge.example" }, { domain: "brightforge.example" }] },
  ])("rejects oversized, personal, malformed, or duplicate domain batches", async (input) => {
    const response = await POST(request(JSON.stringify(input)));
    expect(response.status).toBe(400);
    expect(generateJson).not.toHaveBeenCalled();
  });

  it.each([
    { companies: [] },
    {
      companies: [
        {
          domain: "other.example",
          displayName: "Other",
          industry: "Manufacturing",
          size: "unknown",
          confidence: "low",
        },
      ],
    },
  ])("rejects incomplete or invented domains", async ({ companies }) => {
    vi.mocked(generateJson).mockResolvedValue({ data: { companies }, model: "mock", ms: 1 });
    const response = await POST(
      request(JSON.stringify({ domains: [{ domain: "brightforge.example" }] })),
    );
    expect(response.status).toBe(502);
  });

  it("skips AI for an empty domain list", async () => {
    const response = await POST(request('{"domains":[]}'));
    expect(response.status).toBe(200);
    expect((await response.json()).output).toEqual({ companies: [] });
    expect(generateJson).not.toHaveBeenCalled();
  });
});
