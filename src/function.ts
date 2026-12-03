export interface DebounceOptions {
  leading?: boolean;
  trailing?: boolean;
  maxWait?: number;
}

export interface DebouncedFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): ReturnType<T> | undefined;
  cancel(): void;
  flush(): ReturnType<T> | undefined;
}

export interface MemoizeOptions<T extends (...args: any[]) => any> {
  resolver?: (...args: Parameters<T>) => unknown;
  ttl?: number;
  maxSize?: number;
}

export interface MemoizedFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): ReturnType<T>;
  cache: Map<unknown, { val: ReturnType<T>; ts: number }>;
}

export function after<T extends (...args: any[]) => any>(n: number, fn: T): T {
  let count = Math.trunc(n);
  return function (this: unknown, ...args: Parameters<T>) {
    if (--count < 1) return fn.apply(this, args);
  } as T;
}

export function before<T extends (...args: any[]) => any>(n: number, fn: T): T {
  let count = Math.trunc(n);
  let result: ReturnType<T>;
  return function (this: unknown, ...args: Parameters<T>) {
    if (--count > 0) result = fn.apply(this, args);
    return result;
  } as T;
}

export const ary = <T extends (...args: any[]) => any>(fn: T, n = fn.length) =>
  function (this: unknown, ...args: any[]): ReturnType<T> {
    return fn.apply(this, args.slice(0, Math.max(0, Math.trunc(n))));
  };

export const unary = <T extends (...args: any[]) => any>(fn: T) => ary(fn, 1);

export const bind = <T extends (...args: any[]) => any>(fn: T, thisArg: unknown, ...partials: unknown[]) =>
  fn.bind(thisArg, ...partials);

export function curry(fn: (...args: any[]) => any, arity = fn.length): (...args: any[]) => any {
  return function curried(this: unknown, ...args: any[]): any {
    if (args.length >= arity) return fn.apply(this, args);
    return (...more: any[]) => curried.apply(this, [...args, ...more]);
  };
}

export function curryRight(fn: (...args: any[]) => any, arity = fn.length): (...args: any[]) => any {
  return function curried(this: unknown, ...args: any[]): any {
    if (args.length >= arity) return fn.apply(this, args.slice(-arity));
    return (...more: any[]) => curried.apply(this, [...more, ...args]);
  };
}

export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  wait = 0,
  { leading = false, trailing = true, maxWait }: DebounceOptions = {}
): DebouncedFunction<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: Parameters<T> | null = null;
  let lastThis: unknown = null;
  let lastCallTime = 0;
  let lastInvokeTime = 0;
  let result: ReturnType<T> | undefined;

  const invoke = (time: number): ReturnType<T> | undefined => {
    const args = lastArgs!;
    const ctx = lastThis;
    lastArgs = lastThis = null;
    lastInvokeTime = time;
    result = fn.apply(ctx, args);
    return result;
  };

  const startTimer = (delay: number): void => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(onTimeout, delay);
  };

  const remainingWait = (time: number): number => {
    const sinceCall = time - lastCallTime;
    const sinceInvoke = time - lastInvokeTime;
    const waitLeft = wait - sinceCall;
    return maxWait !== undefined ? Math.min(waitLeft, maxWait - sinceInvoke) : waitLeft;
  };

  const shouldInvoke = (time: number): boolean => {
    const sinceCall = time - lastCallTime;
    const sinceInvoke = time - lastInvokeTime;
    return lastCallTime === 0 || sinceCall >= wait || sinceCall < 0 || (maxWait !== undefined && sinceInvoke >= maxWait);
  };

  const onTimeout = (): ReturnType<T> | undefined => {
    const time = Date.now();
    if (shouldInvoke(time)) {
      timer = null;
      if (trailing && lastArgs) return invoke(time);
      lastArgs = lastThis = null;
      return result;
    }
    startTimer(remainingWait(time));
    return result;
  };

  function debounced(this: unknown, ...args: Parameters<T>): ReturnType<T> | undefined {
    const time = Date.now();
    const isInvoking = shouldInvoke(time);
    lastArgs = args;
    lastThis = this;
    lastCallTime = time;

    if (isInvoking && timer === null) {
      lastInvokeTime = time;
      startTimer(wait);
      return leading ? invoke(time) : result;
    }
    if (maxWait !== undefined && timer !== null && time - lastInvokeTime >= maxWait) {
      startTimer(wait);
      return invoke(time);
    }
    if (timer === null) startTimer(wait);
    return result;
  }

  debounced.cancel = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    lastArgs = lastThis = null;
    lastCallTime = lastInvokeTime = 0;
  };

  debounced.flush = () =>
    timer === null
      ? result
      : (clearTimeout(timer), (timer = null), trailing && lastArgs ? invoke(Date.now()) : result);

  return debounced as DebouncedFunction<T>;
}

export const throttle = <T extends (...args: any[]) => any>(
  fn: T,
  wait = 0,
  { leading = true, trailing = true }: Pick<DebounceOptions, 'leading' | 'trailing'> = {}
): DebouncedFunction<T> => debounce(fn, wait, { leading, trailing, maxWait: wait });

export const defer = (fn: (...args: any[]) => void, ...args: unknown[]): ReturnType<typeof setTimeout> =>
  setTimeout(() => fn(...args), 1);
export const delay = (fn: (...args: any[]) => void, wait: number, ...args: unknown[]): ReturnType<typeof setTimeout> =>
  setTimeout(() => fn(...args), wait);

export const flip = <T extends (...args: any[]) => any>(fn: T) =>
  function (this: unknown, ...args: any[]): ReturnType<T> {
    return fn.apply(this, args.reverse());
  };

/** Memoizes a function with optional `resolver`, `ttl` (ms), and `maxSize` (LRU eviction) to prevent memory leaks. */
export function memoize<T extends (...args: any[]) => any>(
  fn: T,
  options?: MemoizeOptions<T> | ((...args: Parameters<T>) => unknown)
): MemoizedFunction<T> {
  const opts = typeof options === 'function' ? { resolver: options } : options || {};
  const { resolver, ttl, maxSize } = opts;
  const cache = new Map<unknown, { val: ReturnType<T>; ts: number }>();

  function memoized(this: unknown, ...args: Parameters<T>): ReturnType<T> {
    const key = resolver ? resolver.apply(this, args) : args[0];
    if (cache.has(key)) {
      const entry = cache.get(key)!;
      if (ttl == null || Date.now() - entry.ts < ttl) {
        if (maxSize) {
          cache.delete(key);
          cache.set(key, entry);
        }
        return entry.val;
      }
      cache.delete(key);
    }
    const val = fn.apply(this, args);
    if (maxSize && cache.size >= maxSize) {
      const oldestKey = cache.keys().next().value;
      cache.delete(oldestKey);
    }
    cache.set(key, { val, ts: Date.now() });
    return val;
  }
  memoized.cache = cache;
  return memoized as MemoizedFunction<T>;
}

export const negate = <T extends (...args: any[]) => boolean>(pred: T): T =>
  function (this: unknown, ...args: Parameters<T>) {
    return !pred.apply(this, args);
  } as T;

export const once = <T extends (...args: any[]) => any>(fn: T): T => before(2, fn);

export const overArgs = (
  fn: (...args: any[]) => any,
  ...transforms: Array<((v: any) => any) | ReadonlyArray<(v: any) => any>>
) => {
  const fns = transforms.flat();
  return function (this: unknown, ...args: any[]) {
    return fn.apply(this, args.map((a, i) => (fns[i] ? fns[i](a) : a)));
  };
};

export const partial = (fn: (...args: any[]) => any, ...partials: unknown[]) =>
  function (this: unknown, ...args: unknown[]) {
    return fn.apply(this, [...partials, ...args]);
  };

export const partialRight = (fn: (...args: any[]) => any, ...partials: unknown[]) =>
  function (this: unknown, ...args: unknown[]) {
    return fn.apply(this, [...args, ...partials]);
  };

export const rearg = (fn: (...args: any[]) => any, ...indexes: Array<number | readonly number[]>) => {
  const order = indexes.flat();
  return function (this: unknown, ...args: unknown[]) {
    const next = order.map((idx) => args[idx]);
    return fn.apply(this, next);
  };
};

export const rest = (fn: (...args: any[]) => any, start = fn.length - 1) =>
  function (this: unknown, ...args: unknown[]) {
    const head = args.slice(0, start);
    const tail = args.slice(start);
    return fn.apply(this, [...head, tail]);
  };

export const spread = (fn: (...args: any[]) => any) =>
  function (this: unknown, args: readonly unknown[]) {
    return fn.apply(this, Array.isArray(args) ? args : []);
  };

export const wrap = <T, R>(value: T, wrapper: (val: T, ...args: any[]) => R) => partial(wrapper, value);

/** Enforces a sliding-window execution limit per `interval` ms, queuing calls cleanly as Promises. */
export function rateLimit<T extends (...args: any[]) => any>(
  fn: T,
  { limit = 5, interval = 1000 }: { limit?: number; interval?: number } = {}
): (...args: Parameters<T>) => Promise<Awaited<ReturnType<T>>> {
  const max = Math.max(1, Math.trunc(limit));
  const timestamps: number[] = [];
  const queue: Array<() => void> = [];
  let timer: ReturnType<typeof setTimeout> | null = null;

  const drain = () => {
    timer = null;
    const now = Date.now();
    while (timestamps.length && now - timestamps[0] >= interval) timestamps.shift();
    while (queue.length && timestamps.length < max) {
      timestamps.push(Date.now());
      queue.shift()!();
    }
    if (queue.length && !timer) {
      const wait = Math.max(1, interval - (Date.now() - timestamps[0]));
      timer = setTimeout(drain, wait);
    }
  };

  return function (this: unknown, ...args: Parameters<T>): Promise<Awaited<ReturnType<T>>> {
    return new Promise((resolve, reject) => {
      queue.push(() => {
        Promise.resolve()
          .then(() => fn.apply(this, args))
          .then(resolve, reject);
      });
      drain();
    });
  };
}
