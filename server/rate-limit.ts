// A small in-memory limiter for the contact form. It keeps only timestamps against an address, in memory, and forgets them when
// the window passes or the server restarts: nothing about a visitor is written to disk. Because it lives in one process, run a
// single instance (or put a shared limiter at your proxy) if you scale out.
export interface RateLimiter {
  /** Seconds until `key` may submit again, or 0 when it is not limited. Counts nothing. */
  retryAfter(key: string): number;
  /** Records one accepted submission for `key`. */
  record(key: string): void;
}

interface Options {
  readonly limit: number;
  readonly windowMs: number;
  readonly now?: () => number;
  /** Upper bound on remembered addresses, so a flood of different addresses cannot grow memory without limit. */
  readonly maxKeys?: number;
}

export function createRateLimiter({ limit, windowMs, now = Date.now, maxKeys = 5000 }: Options): RateLimiter {
  const hits = new Map<string, number[]>();

  const fresh = (key: string, at: number): number[] => {
    const kept = (hits.get(key) ?? []).filter((stamp) => at - stamp < windowMs);
    if (kept.length > 0) hits.set(key, kept);
    else hits.delete(key);
    return kept;
  };

  return {
    retryAfter(key) {
      const at = now();
      const stamps = fresh(key, at);
      if (stamps.length < limit) return 0;
      const oldest = stamps[stamps.length - limit] ?? at;
      return Math.max(1, Math.ceil((oldest + windowMs - at) / 1000));
    },
    record(key) {
      const at = now();
      const stamps = fresh(key, at);
      stamps.push(at);
      hits.set(key, stamps);

      if (hits.size > maxKeys) {
        for (const other of [...hits.keys()]) fresh(other, at);
        // Still too many live addresses: forget the ones seen longest ago.
        for (const other of hits.keys()) {
          if (hits.size <= maxKeys) break;
          if (other !== key) hits.delete(other);
        }
      }
    },
  };
}
