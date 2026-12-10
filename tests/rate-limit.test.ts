import { describe, expect, it } from "vitest";
import { createRateLimiter, getIp } from "@/lib/lab/rate-limit";

describe("sliding-window rate limiter", () => {
  it("allows eight requests, then blocks with a rounded retryAfter", () => {
    let time = 0;

    const limit = createRateLimiter({
      now: () => time,
    });

    for (let i = 0; i < 8; i++)
      expect(limit("a")).toEqual({
        ok: true,
      });

    time = 1500;

    expect(limit("a")).toEqual({
      ok: false,
      retryAfter: 59,
    });

    expect(limit("b")).toEqual({
      ok: true,
    });

    time = 60_000;

    expect(limit("a")).toEqual({
      ok: true,
    });
  });

  it("keeps a daily window after the minute expires", () => {
    let time = 0;

    const limit = createRateLimiter({
      perMinute: 2,
      perDay: 3,
      now: () => time,
    });

    limit("a");
    limit("a");
    time = 60_000;
    limit("a");

    expect(limit("a")).toEqual({
      ok: false,
      retryAfter: 86_340,
    });

    time = 86_400_000;

    expect(limit("a")).toEqual({
      ok: true,
    });
  });

  it("bounds the client store and expires inactive clients", () => {
    let time = 0;

    const limit = createRateLimiter({
      maxKeys: 1,
      now: () => time,
    });

    expect(limit("a")).toEqual({
      ok: true,
    });

    expect(limit("b")).toEqual({
      ok: false,
      retryAfter: 60,
    });

    time = 86_400_000;

    expect(limit("b")).toEqual({
      ok: true,
    });
  });

  it("uses the first forwarded IP and handles a missing header", () => {
    expect(
      getIp(
        new Headers({
          "x-forwarded-for": " 192.0.2.1, 10.0.0.1",
        }),
      ),
    ).toBe("192.0.2.1");

    expect(getIp(new Headers())).toBe("unknown");
  });
});
