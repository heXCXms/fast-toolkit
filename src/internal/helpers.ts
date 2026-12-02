/** @internal Shared low-level helpers kept compact for minimal bundle size. */

export type Path = string | ReadonlyArray<string | number | symbol>;
export type Iteratee<T = any, R = unknown> =
  | ((value: T, indexOrKey?: any, collection?: any) => R)
  | keyof T
  | string
  | [string, unknown]
  | Partial<T>;

export const UNSAFE_KEYS = new Set<string>(['__proto__', 'constructor', 'prototype']);

export const isSafeKey = (key: unknown): boolean => !UNSAFE_KEYS.has(String(key));

export const getTag = (v: unknown): string => Object.prototype.toString.call(v);

export const isObjectLike = (v: unknown): v is Record<string, any> => v !== null && typeof v === 'object';

export const isLength = (v: unknown): boolean =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER;

export const isArrayLike = (v: unknown): boolean =>
  v != null && typeof v !== 'function' && isLength((v as { length?: unknown }).length);

export const isPlainObject = (v: unknown): v is Record<string, unknown> => {
  if (!isObjectLike(v) || getTag(v) !== '[object Object]') return false;
  const proto = Object.getPrototypeOf(v);
  return proto === null || proto === Object.prototype;
};

const PATH_RE = /[^.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g;

/** Converts a dot/bracket path string or array into an array of keys. */
export function toPath(path: Path): Array<string | symbol> {
  if (Array.isArray(path)) return path.map((k) => (typeof k === 'symbol' ? k : String(k)));
  if (path == null) return [];
  if (typeof path === 'symbol') return [path];
  const str = String(path);
  if (!str) return [];
  const res: Array<string | symbol> = [];
  if (str.charCodeAt(0) === 46 /* '.' */) res.push('');
  str.replace(PATH_RE, (match, num, quote, sub) => {
    res.push(quote ? sub.replace(/\\(\\)?/g, '$1') : num !== undefined ? num : match);
    return match;
  });
  return res;
}

/** Safely reads a nested property path on an object. */
export function baseGet(obj: unknown, path: Path, defaultValue?: unknown): any {
  if (obj == null) return defaultValue;
  if (typeof path === 'string' && !path.includes('.') && !path.includes('[')) {
    if (!isSafeKey(path)) return defaultValue;
    const v = (obj as Record<string, any>)[path];
    return v === undefined ? defaultValue : v;
  }
  const keys = Array.isArray(path) ? path : toPath(path);
  let cur: any = obj;
  for (let i = 0; i < keys.length; i++) {
    if (cur == null) return defaultValue;
    const key = keys[i];
    if (!isSafeKey(key)) return defaultValue;
    cur = cur[key as any];
  }
  return cur === undefined ? defaultValue : cur;
}

/** Safely writes a nested property path on an object, blocking prototype pollution. */
export function baseSet<T extends object>(
  obj: T,
  path: Path,
  value: unknown,
  customizer?: (existing: unknown, key: string | symbol, obj: any) => unknown
): T {
  if (!isObjectLike(obj) && typeof obj !== 'function') return obj;
  const keys = toPath(path);
  let cur: any = obj;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (!isSafeKey(key)) return obj;
    let nextVal = value;
    if (i !== keys.length - 1) {
      const existing = cur[key as any];
      let nested = customizer ? customizer(existing, key, cur) : undefined;
      if (nested === undefined) {
        if (isObjectLike(existing) || typeof existing === 'function') {
          nested = existing;
        } else {
          const nextKey = keys[i + 1];
          nested = /^(?:0|[1-9]\d*)$/.test(String(nextKey)) ? [] : {};
        }
      }
      nextVal = nested;
    }
    cur[key as any] = nextVal;
    cur = cur[key as any];
  }
  return obj;
}

/** Deep structural equality check supporting primitives, Dates, RegExps, Maps, Sets, Arrays, and circular refs. */
export function baseIsEqual(
  a: unknown,
  b: unknown,
  customizer?: (a: unknown, b: unknown) => boolean | undefined,
  seen?: WeakMap<object, unknown>
): boolean {
  if (customizer) {
    const res = customizer(a, b);
    if (res !== undefined) return Boolean(res);
  }
  if (Object.is(a, b)) return true;
  if (!isObjectLike(a) || !isObjectLike(b)) return false;

  const tagA = getTag(a);
  const tagB = getTag(b);
  if (tagA !== tagB) return false;

  if (tagA === '[object Date]') return Object.is((a as Date).getTime(), (b as Date).getTime());
  if (tagA === '[object RegExp]') {
    return (a as RegExp).source === (b as RegExp).source && (a as RegExp).flags === (b as RegExp).flags;
  }

  seen = seen || new WeakMap();
  if (seen.get(a) === b) return true;
  seen.set(a, b);

  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!baseIsEqual(a[i], b[i], customizer, seen)) return false;
    }
    return true;
  }

  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) return false;
    for (const [k, v] of a) {
      if (!b.has(k) || !baseIsEqual(v, b.get(k), customizer, seen)) return false;
    }
    return true;
  }

  if (a instanceof Set && b instanceof Set) {
    if (a.size !== b.size) return false;
    for (const v of a) {
      if (b.has(v)) continue;
      let found = false;
      for (const bv of b) {
        if (baseIsEqual(v, bv, customizer, seen)) {
          found = true;
          break;
        }
      }
      if (!found) return false;
    }
    return true;
  }

  if (ArrayBuffer.isView(a) && ArrayBuffer.isView(b)) {
    if (a.byteLength !== b.byteLength) return false;
    const va = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    const vb = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
    for (let i = 0; i < va.length; i++) if (va[i] !== vb[i]) return false;
    return true;
  }

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    const k = keysA[i];
    if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
    if (!baseIsEqual(a[k], b[k], customizer, seen)) return false;
  }
  return true;
}

/** Checks if `obj` contains all matching key/value structures of `src`. */
export function baseIsMatch(
  obj: unknown,
  src: unknown,
  customizer?: (ov: unknown, sv: unknown, k: string, obj: any, src: any) => boolean | undefined
): boolean {
  if (obj === src) return true;
  if (src == null || !isObjectLike(src)) return baseIsEqual(obj, src, customizer as any);
  if (obj == null) return false;
  const keys = Object.keys(src);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (!isSafeKey(k)) continue;
    const sv = src[k];
    const ov = (obj as Record<string, any>)[k];
    if (customizer) {
      const custom = customizer(ov, sv, k, obj, src);
      if (custom !== undefined) {
        if (!custom) return false;
        continue;
      }
    }
    if (isObjectLike(sv)) {
      if (!baseIsMatch(ov, sv, customizer)) return false;
    } else if (!Object.is(ov, sv) || !(k in Object(obj))) {
      return false;
    }
  }
  return true;
}

/** Converts shorthand iteratees (fn, 'path', ['path', val], { match }) into functions. */
export function toIteratee<T = any>(iter: Iteratee<T> | null | undefined): (value: T, index?: any, col?: any) => any {
  if (iter == null) return (v) => v;
  if (typeof iter === 'function') return iter as (v: T, i?: any, c?: any) => any;
  if (typeof iter === 'string' || typeof iter === 'number' || typeof iter === 'symbol') {
    const simple = typeof iter !== 'string' || (!iter.includes('.') && !iter.includes('['));
    if (simple) {
      return isSafeKey(iter) ? (obj: any) => (obj == null ? undefined : obj[iter as any]) : () => undefined;
    }
    const path = toPath(iter);
    return (obj: any) => baseGet(obj, path);
  }
  if (Array.isArray(iter)) {
    const [path, val] = iter;
    return (obj: any) => baseIsEqual(baseGet(obj, path), val);
  }
  if (isObjectLike(iter)) {
    return (obj: any) => baseIsMatch(obj, iter);
  }
  return (v) => v;
}

/** Safe deep clone supporting circular refs, Map, Set, Date, RegExp, TypedArrays, and Arrays. */
export function baseCloneDeep<T>(value: T, customizer?: (v: unknown) => unknown, seen?: WeakMap<object, any>): T {
  if (customizer) {
    const custom = customizer(value);
    if (custom !== undefined) return custom as T;
  }
  if (!isObjectLike(value)) return value;
  const tag = getTag(value);
  if (tag === '[object Date]') return new Date((value as unknown as Date).getTime()) as T;
  if (tag === '[object RegExp]') {
    const re = value as unknown as RegExp;
    return new RegExp(re.source, re.flags) as T;
  }
  if (tag === '[object ArrayBuffer]') return (value as unknown as ArrayBuffer).slice(0) as T;
  if (ArrayBuffer.isView(value)) {
    if (tag === '[object DataView]') {
      const dv = value as unknown as DataView;
      return new DataView(dv.buffer.slice(dv.byteOffset, dv.byteOffset + dv.byteLength)) as T;
    }
    const Ctor = (value as any).constructor;
    return new Ctor(value) as T;
  }

  seen = seen || new WeakMap();
  if (seen.has(value)) return seen.get(value);

  if (Array.isArray(value)) {
    const out: any[] = new Array(value.length);
    seen.set(value, out);
    for (let i = 0; i < value.length; i++) {
      out[i] = baseCloneDeep(value[i], customizer, seen);
    }
    return out as T;
  }
  if (value instanceof Map) {
    const out = new Map();
    seen.set(value, out);
    for (const [k, v] of value) out.set(baseCloneDeep(k, customizer, seen), baseCloneDeep(v, customizer, seen));
    return out as T;
  }
  if (value instanceof Set) {
    const out = new Set();
    seen.set(value, out);
    for (const v of value) out.add(baseCloneDeep(v, customizer, seen));
    return out as T;
  }

  const proto = Object.getPrototypeOf(value);
  const out: Record<string, any> = proto === null ? Object.create(null) : {};
  seen.set(value, out);
  const keys = Object.keys(value);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (!isSafeKey(k)) continue;
    out[k] = baseCloneDeep(value[k], customizer, seen);
  }
  return out as T;
}
