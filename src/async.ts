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

export interface PollOptions {
  interval?: number;
  maxAttempts?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

/** Repeatedly polls `fn` until `until(result)` is true, `maxAttempts`/`timeoutMs` expires, or `signal` aborts. */
export async function poll<T>(
  fn: (attempt: number) => Promise<T> | T,
  until: (result: T) => boolean,
  { interval = 250, maxAttempts = 20, timeoutMs, signal }: PollOptions = {}
): Promise<T> {
  const started = Date.now();
  for (let attempt = 1; attempt <= Math.max(1, maxAttempts); attempt++) {
    if (signal?.aborted) throw new Error('Polling aborted');
    if (timeoutMs !== undefined && Date.now() - started >= timeoutMs) {
      throw new Error(`Polling timed out after ${timeoutMs}ms`);
    }
    const res = await fn(attempt);
    if (until(res)) return res;
    if (attempt < maxAttempts && interval > 0) await sleep(interval);
  }
  throw new Error(`Polling exceeded ${maxAttempts} attempts`);
}

/** Asynchronously filters an iterable using `predicate` while respecting a `concurrency` limit and preserving order. */
export async function pFilter<T>(
  items: Iterable<T>,
  predicate: (item: T, index: number, array: T[]) => Promise<boolean> | boolean,
  options: { concurrency?: number } = {}
): Promise<T[]> {
  const list = Array.from(items || []);
  const flags = await pMap(list, async (item, i, arr) => Boolean(await predicate(item, i, arr)), options);
  const out: T[] = [];
  for (let i = 0; i < list.length; i++) if (flags[i]) out.push(list[i]);
  return out;
}

export interface AsyncQueue {
  add<T>(task: () => Promise<T> | T): Promise<T>;
  pause(): void;
  resume(): void;
  readonly size: number;
  readonly activeCount: number;
}

/** Creates an in-memory async task queue with concurrency control and pause/resume support. */
export function createQueue({ concurrency = 2 }: { concurrency?: number } = {}): AsyncQueue {
  const limit = Math.max(1, Math.trunc(concurrency));
  const queue: Array<() => void> = [];
  let active = 0;
  let paused = false;

  const next = () => {
    while (!paused && active < limit && queue.length > 0) {
      const run = queue.shift()!;
      run();
    }
  };

  return {
    add<T>(task: () => Promise<T> | T): Promise<T> {
      return new Promise<T>((resolve, reject) => {
        queue.push(() => {
          active++;
          Promise.resolve()
            .then(task)
            .then(resolve, reject)
            .finally(() => {
              active--;
              next();
            });
        });
        next();
      });
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
      next();
    },
    get size() {
      return queue.length;
    },
    get activeCount() {
      return active;
    },
  };
}

export interface CircuitBreakerOptions {
  failureThreshold?: number;
  cooldownMs?: number;
}

/** Wraps an async function with a circuit breaker that opens after repeated failures and recovers after cooldown. */
export function circuitBreaker<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  { failureThreshold = 3, cooldownMs = 5000 }: CircuitBreakerOptions = {}
): ((...args: Parameters<T>) => Promise<Awaited<ReturnType<T>>>) & {
  getState: () => 'CLOSED' | 'OPEN' | 'HALF_OPEN';
  reset: () => void;
} {
  let failures = 0;
  let state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  let openedAt = 0;

  const wrapped = async function (this: unknown, ...args: Parameters<T>): Promise<Awaited<ReturnType<T>>> {
    if (state === 'OPEN') {
      if (Date.now() - openedAt >= cooldownMs) {
        state = 'HALF_OPEN';
      } else {
        const err = new Error(`Circuit is OPEN (cooldown ${cooldownMs}ms)`);
        err.name = 'CircuitOpenError';
        throw err;
      }
    }
    try {
      const result = await fn.apply(this, args);
      failures = 0;
      state = 'CLOSED';
      return result;
    } catch (err) {
      failures++;
      if (failures >= failureThreshold || state === 'HALF_OPEN') {
        state = 'OPEN';
        openedAt = Date.now();
      }
      throw err;
    }
  };

  wrapped.getState = () => (state === 'OPEN' && Date.now() - openedAt >= cooldownMs ? 'HALF_OPEN' : state);
  wrapped.reset = () => {
    failures = 0;
    state = 'CLOSED';
    openedAt = 0;
  };
  return wrapped;
}

/** Coalesces rapid single-item calls within `wait` ms into one batched call and distributes individual results. */
export function batchAsync<K, V>(
  batchFn: (keys: K[]) => Promise<V[] | Map<K, V>>,
  { wait = 10, maxBatchSize = 50 }: { wait?: number; maxBatchSize?: number } = {}
): (key: K) => Promise<V> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: Array<{ key: K; resolve: (v: V) => void; reject: (e: unknown) => void }> = [];

  const flush = async () => {
    timer = null;
    const batch = pending;
    pending = [];
    if (!batch.length) return;
    try {
      const res = await batchFn(batch.map((b) => b.key));
      if (res instanceof Map) {
        batch.forEach((b) => b.resolve(res.get(b.key) as V));
      } else {
        batch.forEach((b, idx) => b.resolve(res[idx]));
      }
    } catch (err) {
      batch.forEach((b) => b.reject(err));
    }
  };

  return (key: K): Promise<V> =>
    new Promise<V>((resolve, reject) => {
      pending.push({ key, resolve, reject });
      if (pending.length >= maxBatchSize) {
        if (timer) clearTimeout(timer);
        void flush();
      } else if (!timer) {
        timer = setTimeout(() => {
          void flush();
        }, wait);
      }
    });
}

/** Deduplicates concurrent in-flight async calls sharing the same key so work only executes once. */
export function singleFlight<K, V>(fn: (key: K) => Promise<V>): (key: K) => Promise<V> {
  const inFlight = new Map<K, Promise<V>>();
  return (key: K): Promise<V> => {
    const existing = inFlight.get(key);
    if (existing) return existing;
    const promise = Promise.resolve()
      .then(() => fn(key))
      .finally(() => {
        inFlight.delete(key);
      });
    inFlight.set(key, promise);
    return promise;
  };
}

/** Creates an `AbortSignal` that aborts after `timeoutMs` and optionally composes with an external `AbortSignal`. */
export function withTimeoutSignal(timeoutMs: number, externalSignal?: AbortSignal): AbortSignal {
  const timeoutSignal =
    typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(Math.max(0, timeoutMs))
      : (() => {
          const ac = new AbortController();
          setTimeout(() => ac.abort(new Error(`Timed out after ${timeoutMs}ms`)), Math.max(0, timeoutMs));
          return ac.signal;
        })();

  if (!externalSignal) return timeoutSignal;
  if (typeof (AbortSignal as { any?: (signals: AbortSignal[]) => AbortSignal }).any === 'function') {
    return (AbortSignal as { any: (signals: AbortSignal[]) => AbortSignal }).any([externalSignal, timeoutSignal]);
  }
  const combined = new AbortController();
  const forward = (src: AbortSignal) => {
    if (!combined.signal.aborted) combined.abort(src.reason);
  };
  if (externalSignal.aborted) {
    forward(externalSignal);
  } else {
    externalSignal.addEventListener('abort', () => forward(externalSignal), { once: true });
    timeoutSignal.addEventListener('abort', () => forward(timeoutSignal), { once: true });
  }
  return combined.signal;
}

export interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
}

/** Cross-runtime `Promise.withResolvers()` helper returning `{ promise, resolve, reject }`. */
export function withResolvers<T = void>(): Deferred<T> {
  const P = Promise as unknown as { withResolvers?: <U>() => Deferred<U> };
  if (typeof P.withResolvers === 'function') return P.withResolvers<T>();
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

export interface SettledSummary<R> {
  fulfilled: R[];
  rejected: unknown[];
  results: PromiseSettledResult<R>[];
}

/** Runs async `mapper` over `items` with bounded `concurrency` and returns fulfilled, rejected, and raw settled results. */
export async function pSettled<T, R>(
  items: Iterable<T>,
  mapper: (item: T, index: number, array: T[]) => Promise<R> | R,
  { concurrency = 5 }: { concurrency?: number } = {}
): Promise<SettledSummary<R>> {
  const list = Array.from(items || []);
  const results = new Array<PromiseSettledResult<R>>(list.length);
  const fulfilled: R[] = [];
  const rejected: unknown[] = [];
  const limit = Math.max(1, Math.min(Math.trunc(concurrency), list.length || 1));
  let index = 0;

  async function worker(): Promise<void> {
    while (index < list.length) {
      const current = index++;
      try {
        const value = await mapper(list[current], current, list);
        results[current] = { status: 'fulfilled', value };
      } catch (reason) {
        results[current] = { status: 'rejected', reason };
      }
    }
  }

  await Promise.all(Array.from({ length: limit }, worker));
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    if (r.status === 'fulfilled') fulfilled.push(r.value);
    else rejected.push(r.reason);
  }
  return { fulfilled, rejected, results };
}

/** Measures high-resolution execution duration (ms) of any sync or async function via `performance.now()`. */
export async function measureAsync<T>(fn: () => Promise<T> | T): Promise<{ result: T; durationMs: number }> {
  const start = performance.now();
  const result = await fn();
  return { result, durationMs: Number((performance.now() - start).toFixed(3)) };
}
