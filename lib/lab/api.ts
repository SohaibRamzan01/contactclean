import { NextResponse } from "next/server";
import { z } from "zod";
import { AiError, getModel, hasKey } from "./gemini";
import { getIp, rateLimit } from "./rate-limit";
import { createStepTimer, type StepTimer } from "./timer";
import type { ApiError, RunResult } from "./types";

const statuses = {
  NO_KEY: 503,
  RATE_LIMIT: 429,
  TOO_LARGE: 413,
  BAD_INPUT: 400,
  AI_FAILED: 502,
} as const;

function errorResponse(code: ApiError["error"]["code"], message: string, retryAfter?: number) {
  return NextResponse.json<ApiError>(
    {
      error: {
        code,
        message,

        ...(retryAfter
          ? {
              retryAfter,
            }
          : {}),
      },
    },
    {
      status: statuses[code],

      headers: {
        "Cache-Control": "no-store",

        ...(retryAfter
          ? {
              "Retry-After": String(retryAfter),
            }
          : {}),
      },
    },
  );
}

async function readBody(req: Request, maxBytes: number) {
  if (Number(req.headers.get("content-length")) > maxBytes)
    throw new AiError("TOO_LARGE", "This input is too large. Please shorten it.");

  const reader = req.body?.getReader();

  if (!reader) throw new AiError("BAD_INPUT", "Please provide valid input.");

  let size = 0;
  const chunks: Uint8Array[] = [];

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      size += value.byteLength;

      if (size > maxBytes) {
        await reader.cancel();
        throw new AiError("TOO_LARGE", "This input is too large. Please shorten it.");
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(size);
  let offset = 0;

  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }

  try {
    return JSON.parse(
      new TextDecoder("utf-8", {
        fatal: true,
      }).decode(bytes),
    ) as unknown;
  } catch {
    throw new AiError("BAD_INPUT", "Please provide valid JSON input.");
  }
}

export async function handleRun<TInput, TOutput>({
  req,
  input,
  maxBytes = 32_000,
  run,
}: {
  req: Request;
  input: z.ZodType<TInput>;
  maxBytes?: number;
  run: (data: TInput, timer: StepTimer) => Promise<TOutput>;
}) {
  if (!hasKey())
    return errorResponse("NO_KEY", "Live AI is off for this demo. Try one of the samples.");

  const limit = rateLimit(getIp(req.headers));

  if (!limit.ok)
    return errorResponse(
      "RATE_LIMIT",
      "You have reached the demo limit. Please try again later.",
      limit.retryAfter,
    );

  try {
    const body = await readBody(req, maxBytes);
    const parsed = input.safeParse(body);

    if (!parsed.success)
      return errorResponse("BAD_INPUT", "Please check your input and try again.");

    const timer = createStepTimer();
    const output = await run(parsed.data, timer);

    return NextResponse.json<RunResult<TOutput>>(
      {
        mode: "live",
        model: getModel(),
        ...timer.finish(),
        output,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    if (error instanceof AiError) return errorResponse(error.code, error.message, error.retryAfter);

    return errorResponse(
      "AI_FAILED",
      "The AI could not complete this run. Please try again or use a sample.",
    );
  }
}
