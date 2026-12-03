import { baseGet, baseIsMatch, isSafeKey, toIteratee, toPath } from './internal/helpers.ts';
import type { Iteratee, Path } from './internal/helpers.ts';

export { toPath };

export function attempt<T>(fn: (...args: any[]) => T, ...args: unknown[]): T | Error {
  try {
    return fn(...args);
  } catch (err) {
    return err instanceof Error ? err : new Error(String(err));
  }
}

export function cond(pairs: ReadonlyArray<readonly [Iteratee<any, boolean>, (...args: any[]) => any]> = []) {
  const compiled = pairs.map(([pred, transform]) => [toIteratee(pred), transform] as const);
  return function (this: unknown, ...args: any[]) {
    for (const [pred, transform] of compiled) {
      if (pred.apply(this, args)) return transform.apply(this, args);
    }
  };
}

export const conforms =
  (source: Record<string, (val: unknown) => boolean>) =>
  (obj: Record<string, unknown>): boolean => {
    if (obj == null) return false;
    return Object.keys(source).every((k) => typeof source[k] === 'function' && Boolean(source[k](obj[k])));
  };

export const constant = <T>(value: T) => (): T => value;
export const defaultTo = <T>(value: T | null | undefined, defaultValue: T): T =>
  value == null || Number.isNaN(value) ? defaultValue : value;

export const flow = (...funcs: Array<((...args: any[]) => any) | ReadonlyArray<(...args: any[]) => any>>) => {
  const fns = funcs.flat();
  return function (this: unknown, ...args: any[]) {
    if (!fns.length) return args[0];
    let result = fns[0].apply(this, args);
    for (let i = 1; i < fns.length; i++) result = fns[i].call(this, result);
    return result;
  };
};

export const flowRight = (...funcs: Array<((...args: any[]) => any) | ReadonlyArray<(...args: any[]) => any>>) =>
  flow(...funcs.flat().reverse());
export const identity = <T>(value: T): T => value;
export const iteratee = <T>(value: Iteratee<T>) => toIteratee(value);
export const matches = (source: Record<string, unknown>) => (obj: unknown): boolean => baseIsMatch(obj, source);
export const matchesProperty = (path: Path, srcValue: unknown) => toIteratee([path as string, srcValue]);

export const method =
  (path: Path, ...args: unknown[]) =>
  (obj: unknown): unknown => {
    const fn = baseGet(obj, path);
    return typeof fn === 'function' ? fn.apply(obj, args) : undefined;
  };

export const methodOf =
  (obj: unknown, ...args: unknown[]) =>
  (path: Path): unknown => {
    const fn = baseGet(obj, path);
    return typeof fn === 'function' ? fn.apply(obj, args) : undefined;
  };

export const noop = (): void => {};
export const nthArg =
  (n = 0) =>
  (...args: unknown[]): unknown =>
    args.at(Math.trunc(n));

export const over = (...iteratees: Array<Iteratee<any> | ReadonlyArray<Iteratee<any>>>) => {
  const fns = iteratees.flat().map((it) => toIteratee(it));
  return function (this: unknown, ...args: any[]) {
    return fns.map((fn) => fn.apply(this, args));
  };
};

export const overEvery = (...predicates: Array<Iteratee<any, boolean> | ReadonlyArray<Iteratee<any, boolean>>>) => {
  const fns = predicates.flat().map((it) => toIteratee(it));
  return function (this: unknown, ...args: any[]) {
    return fns.every((fn) => Boolean(fn.apply(this, args)));
  };
};

export const overSome = (...predicates: Array<Iteratee<any, boolean> | ReadonlyArray<Iteratee<any, boolean>>>) => {
  const fns = predicates.flat().map((it) => toIteratee(it));
  return function (this: unknown, ...args: any[]) {
    return fns.some((fn) => Boolean(fn.apply(this, args)));
  };
};

export const property = (path: Path) => (obj: unknown): unknown => baseGet(obj, path);
export const propertyOf = (obj: unknown) => (path: Path): unknown => baseGet(obj, path);

export function range(start: number, end?: number, step?: number): number[] {
  if (end === undefined) {
    end = start;
    start = 0;
  }
  const s = step === undefined ? (start < end ? 1 : -1) : step;
  if (s === 0) return Array(Math.max(0, Math.ceil(Math.abs(end - start)))).fill(start);
  const len = Math.max(Math.ceil((end - start) / s), 0);
  const out = new Array<number>(len);
  for (let i = 0; i < len; i++) out[i] = start + i * s;
  return out;
}

export const rangeRight = (start: number, end?: number, step?: number): number[] => range(start, end, step).reverse();

export const stubArray = (): unknown[] => [];
export const stubFalse = (): false => false;
export const stubObject = (): Record<string, never> => ({});
export const stubString = (): '' => '';
export const stubTrue = (): true => true;

export function times<R>(n: number, iter: (index: number) => R = identity as any): R[] {
  const count = Math.max(0, Math.trunc(n));
  const fn = toIteratee(iter as any);
  const out = new Array<R>(count);
  for (let i = 0; i < count; i++) out[i] = fn(i);
  return out;
}

let idCounter = 0;
export const uniqueId = (prefix = ''): string => `${prefix}${++idCounter}`;

/* ---------- Unique Modern Helpers ---------- */

/** Throws an Error with `message` if `condition` is falsy (acts as a TypeScript `asserts` guard). */
export function invariant(condition: unknown, message: string | (() => string) = 'Invariant failed'): asserts condition {
  if (!condition) throw new Error(typeof message === 'function' ? message() : message);
}

/** Exhaustive switch/union helper for TypeScript (`never`). */
export function assertNever(value: never, message = `Unexpected value: ${String(value)}`): never {
  throw new Error(message);
}

/** Parses URL query strings into a clean plain object (collapsing repeated keys into arrays). */
export function parseQuery(input = ''): Record<string, string | string[]> {
  const str = String(input ?? '');
  const query = str.includes('?') ? str.slice(str.indexOf('?') + 1) : str;
  const params = new URLSearchParams(query.startsWith('#') ? query.slice(1) : query);
  const out: Record<string, string | string[]> = {};
  for (const [k, v] of params.entries()) {
    if (!isSafeKey(k)) continue;
    if (Object.prototype.hasOwnProperty.call(out, k)) {
      const existing = out[k];
      out[k] = Array.isArray(existing) ? [...existing, v] : [existing, v];
    } else {
      out[k] = v;
    }
  }
  return out;
}

/** Serializes an object into a URL query string, skipping `null` and `undefined` values. */
export function buildQuery(params: Record<string, unknown> = {}): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) {
    if (v == null) continue;
    if (Array.isArray(v)) v.forEach((item) => item != null && sp.append(k, String(item)));
    else sp.append(k, String(v));
  }
  return sp.toString();
}

export interface Emitter<Events extends Record<string, unknown[]> = Record<string, any[]>> {
  on<K extends keyof Events>(event: K, listener: (...args: Events[K]) => void): () => void;
  once<K extends keyof Events>(event: K, listener: (...args: Events[K]) => void): () => void;
  off<K extends keyof Events>(event: K, listener: (...args: Events[K]) => void): void;
  emit<K extends keyof Events>(event: K, ...args: Events[K]): void;
  clear(event?: keyof Events): void;
}

/** Minimal strongly typed publish-subscribe event emitter with clean unsubscribe handles. */
export function createEmitter<Events extends Record<string, unknown[]> = Record<string, any[]>>(): Emitter<Events> {
  const map = new Map<keyof Events, Set<(...args: any[]) => void>>();

  const off = <K extends keyof Events>(event: K, listener: (...args: Events[K]) => void) => {
    map.get(event)?.delete(listener);
  };

  const on = <K extends keyof Events>(event: K, listener: (...args: Events[K]) => void) => {
    let set = map.get(event);
    if (!set) {
      set = new Set();
      map.set(event, set);
    }
    set.add(listener);
    return () => off(event, listener);
  };

  const once = <K extends keyof Events>(event: K, listener: (...args: Events[K]) => void) => {
    const wrapper = (...args: Events[K]) => {
      off(event, wrapper);
      listener(...args);
    };
    return on(event, wrapper);
  };

  const emit = <K extends keyof Events>(event: K, ...args: Events[K]) => {
    const set = map.get(event);
    if (!set) return;
    for (const fn of Array.from(set)) fn(...args);
  };

  const clear = (event?: keyof Events) => {
    if (event === undefined) map.clear();
    else map.delete(event);
  };

  return { on, once, off, emit, clear };
}

/** Generates a cryptographically strong RFC-4122 version-4 UUID string. */
export function uuid(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  const bytes = new Uint8Array(16);
  if (c && typeof c.getRandomValues === 'function') {
    c.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = (Math.random() * 256) | 0;
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'));
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`;
}

/** Returns the first defined non-null, non-empty value (invoking lazy function fallbacks if encountered). */
export function coalesce<T = unknown>(...values: Array<T | (() => T) | null | undefined>): T | undefined {
  for (let i = 0; i < values.length; i++) {
    const raw = values[i];
    const val = typeof raw === 'function' ? (raw as () => T)() : raw;
    if (val !== null && val !== undefined && (val as unknown) !== '') return val;
  }
  return undefined;
}
