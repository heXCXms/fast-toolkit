/** Unique modern Async & Concurrency utilities (zero dependencies). */

export interface RetryOptions {
  attempts?: number;
  delay?: number;
  backoff?: number;
  onRetry?: (error: unknown, attempt: number, waitMs: number) => void;
}

/** Resolves after `ms` milliseconds. */
export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));

/** Rejects with a TimeoutError if `promise` does not settle within `ms` milliseconds. */
export function timeout<T>(promise: Promise<T>, ms: number, message = `Timed out after ${ms}ms`): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    Promise.resolve(promise),
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), Math.max(0, ms));
    }),
  ]).finally(() => clearTimeout(timer));
}

/** Retries an async function up to `attempts` times with optional linear or exponential backoff. */
export async function retry<T>(
  fn: (attempt: number) => Promise<T> | T,
  { attempts = 3, delay = 200, backoff = 2, onRetry }: RetryOptions = {}
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= Math.max(1, attempts); attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastError = err;
      if (attempt >= attempts) break;
      const waitMs = delay * backoff ** (attempt - 1);
      if (onRetry) onRetry(err, attempt, waitMs);
      if (waitMs > 0) await sleep(waitMs);
    }
  }
  throw lastError;
}

/** Maps over an iterable asynchronously with a bounded `concurrency` pool. */
export async function pMap<T, R>(
  items: Iterable<T>,
  mapper: (item: T, index: number, array: T[]) => Promise<R> | R,
  { concurrency = 5 }: { concurrency?: number } = {}
): Promise<R[]> {
  const list = Array.from(items || []);
  const results = new Array<R>(list.length);
  const limit = Math.max(1, Math.min(Math.trunc(concurrency), list.length || 1));
  let index = 0;

  async function worker(): Promise<void> {
    while (index < list.length) {
      const current = index++;
      results[current] = await mapper(list[current], current, list);
    }
  }

  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

/** Promise-aware debounce: returns a Promise resolved with the latest invocation's result. */
export function debounceAsync<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  wait = 200
): (...args: Parameters<T>) => Promise<Awaited<ReturnType<T>>> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: Array<{ resolve: (v: any) => void; reject: (e: unknown) => void }> = [];

  return function (this: unknown, ...args: Parameters<T>) {
    return new Promise((resolve, reject) => {
      if (timer) clearTimeout(timer);
      pending.push({ resolve, reject });
      timer = setTimeout(async () => {
        const waiters = pending;
        pending = [];
        try {
          const val = await fn.apply(this, args);
          waiters.forEach((w) => w.resolve(val));
        } catch (err) {
          waiters.forEach((w) => w.reject(err));
        }
      }, wait);
    });
  };
}

/** Promise-aware throttle: ensures at most one execution per `wait` interval and returns a Promise. */
export function throttleAsync<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  wait = 200
): (...args: Parameters<T>) => Promise<Awaited<ReturnType<T>>> {
  let lastRun = 0;
  let inFlight: Promise<Awaited<ReturnType<T>>> | null = null;

  return async function (this: unknown, ...args: Parameters<T>) {
    const now = Date.now();
    if (inFlight && now - lastRun < wait) return inFlight;
    lastRun = now;
    inFlight = Promise.resolve().then(() => fn.apply(this, args));
    try {
      return await inFlight;
    } finally {
      setTimeout(() => {
        inFlight = null;
      }, wait);
    }
  };
}

/** Go-style `[error, data]` tuple wrapper for sync or async functions without nested try/catch. */
export async function tryCatch<T>(
  fnOrPromise: Promise<T> | ((...args: any[]) => Promise<T> | T),
  ...args: unknown[]
): Promise<[Error, undefined] | [null, T]> {
  try {
    const res = typeof fnOrPromise === 'function' ? await fnOrPromise(...args) : await fnOrPromise;
    return [null, res];
  } catch (err) {
    return [err instanceof Error ? err : new Error(String(err)), undefined];
  }
}
