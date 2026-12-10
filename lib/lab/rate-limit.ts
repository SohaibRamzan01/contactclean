type LimitResult =
  | {
      ok: true;
    }
  | {
      ok: false;
      retryAfter: number;
    };

type Options = {
  perMinute?: number;
  perDay?: number;
  now?: () => number;
  maxKeys?: number;
};

const MINUTE = 60_000;
const DAY = 86_400_000;

/** Process-local only. Use a shared store for multiple server instances. */
export function createRateLimiter({
  perMinute = 8,
  perDay = 60,
  now = Date.now,
  maxKeys = 10_000,
}: Options = {}) {
  if (![perMinute, perDay, maxKeys].every((n) => Number.isInteger(n) && n > 0)) {
    throw new Error("Rate limits must be positive integers.");
  }

  const clients = new Map<string, number[]>();

  return (ip: string): LimitResult => {
    const time = now();

    // Bound memory and remove expired clients without a background timer.
    for (const [key, times] of clients) {
      if (times[times.length - 1] <= time - DAY) clients.delete(key);
    }

    const daily = (clients.get(ip) ?? []).filter((stamp) => stamp > time - DAY);
    const minute = daily.filter((stamp) => stamp > time - MINUTE);

    const waits = [
      minute.length >= perMinute ? minute[minute.length - perMinute] + MINUTE - time : 0,
      daily.length >= perDay ? daily[daily.length - perDay] + DAY - time : 0,
    ];

    const wait = Math.max(...waits);

    if (wait > 0)
      return {
        ok: false,
        retryAfter: Math.ceil(wait / 1000),
      };

    // Fail closed when the process-local store reaches capacity.
    if (!clients.has(ip) && clients.size >= maxKeys)
      return {
        ok: false,
        retryAfter: 60,
      };

    clients.set(ip, [...daily, time]);

    return {
      ok: true,
    };
  };
}

export function getIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

export const rateLimit = createRateLimiter();
