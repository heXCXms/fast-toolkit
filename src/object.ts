import { baseCloneDeep, baseGet, baseIsEqual, baseSet, isObjectLike, isPlainObject, isSafeKey, toIteratee, toPath } from './internal/helpers.ts';
import type { Iteratee, Path } from './internal/helpers.ts';

export interface DiffResult {
  added: Record<string, unknown>;
  removed: Record<string, unknown>;
  changed: Record<string, { from: unknown; to: unknown } | DiffResult>;
}

export function assign<T extends object>(target: T, ...sources: object[]): T {
  if (!isObjectLike(target)) return target;
  for (const src of sources) {
    if (!isObjectLike(src)) continue;
    for (const k of Object.keys(src)) if (isSafeKey(k)) (target as any)[k] = src[k];
  }
  return target;
}

export function assignIn<T extends object>(target: T, ...sources: object[]): T {
  if (!isObjectLike(target)) return target;
  for (const src of sources) {
    if (!isObjectLike(src)) continue;
    for (const k in src) if (isSafeKey(k)) (target as any)[k] = src[k];
  }
  return target;
}
export const extend = assignIn;

export const at = (obj: unknown, ...paths: Array<Path | readonly Path[]>): unknown[] =>
  (paths.flat() as Path[]).map((p) => baseGet(obj, p));

export function defaults<T extends object>(target: T, ...sources: object[]): T {
  if (!isObjectLike(target)) return target;
  for (const src of sources) {
    if (!isObjectLike(src)) continue;
    for (const k in src) {
      if (isSafeKey(k) && (target as any)[k] === undefined) (target as any)[k] = src[k];
    }
  }
  return target;
}

export function defaultsDeep<T extends object>(target: T, ...sources: object[]): T {
  if (!isObjectLike(target)) return target;
  for (const src of sources) {
    if (!isObjectLike(src)) continue;
    for (const k of Object.keys(src)) {
      if (!isSafeKey(k)) continue;
      if ((target as any)[k] === undefined) {
        (target as any)[k] = isPlainObject(src[k]) ? defaultsDeep({}, src[k] as object) : src[k];
      } else if (isPlainObject((target as any)[k]) && isPlainObject(src[k])) {
        defaultsDeep((target as any)[k], src[k] as object);
      }
    }
  }
  return target;
}

export const toPairs = <T = unknown>(obj: Record<string, T> | Map<unknown, T>): Array<[any, T]> => {
  if (obj == null) return [];
  if (obj instanceof Map || obj instanceof Set) return Array.from(obj.entries());
  return Object.entries(obj);
};
export const entries = toPairs;

export function toPairsIn<T = unknown>(obj: Record<string, T>): Array<[string, T]> {
  if (obj == null) return [];
  if (obj instanceof Map || obj instanceof Set) return Array.from((obj as Map<string, T>).entries());
  const out: Array<[string, T]> = [];
  for (const k in obj) out.push([k, obj[k]]);
  return out;
}
export const entriesIn = toPairsIn;

export function findKey<T extends object>(obj: T, pred: Iteratee<T[keyof T], boolean>): string | undefined {
  if (!isObjectLike(obj)) return undefined;
  const fn = toIteratee(pred as any);
  for (const k of Object.keys(obj)) if (fn(obj[k], k, obj)) return k;
  return undefined;
}

export function findLastKey<T extends object>(obj: T, pred: Iteratee<T[keyof T], boolean>): string | undefined {
  if (!isObjectLike(obj)) return undefined;
  const fn = toIteratee(pred as any);
  const ks = Object.keys(obj);
  for (let i = ks.length - 1; i >= 0; i--) if (fn(obj[ks[i]], ks[i], obj)) return ks[i];
  return undefined;
}

export function forIn<T extends object>(obj: T, iter: (val: any, key: string, obj: T) => unknown): T {
  const fn = toIteratee(iter as any);
  for (const k in obj) if (fn((obj as any)[k], k, obj) === false) break;
  return obj;
}

export function forOwn<T extends object>(obj: T, iter: (val: any, key: string, obj: T) => unknown): T {
  if (obj == null) return obj;
  const fn = toIteratee(iter as any);
  for (const k of Object.keys(obj)) if (fn((obj as any)[k], k, obj) === false) break;
  return obj;
}

export const functions = (obj: unknown): string[] =>
  obj == null ? [] : Object.keys(obj as object).filter((k) => typeof (obj as any)[k] === 'function');

export function functionsIn(obj: unknown): string[] {
  const out: string[] = [];
  for (const k in obj as any) if (typeof (obj as any)[k] === 'function') out.push(k);
  return out;
}

export const get = <TDefault = undefined>(obj: unknown, path: Path, defaultValue?: TDefault): any =>
  baseGet(obj, path, defaultValue);

export function has(obj: unknown, path: Path): boolean {
  if (obj == null) return false;
  const ks = toPath(path);
  if (!ks.length) return false;
  let cur: any = obj;
  for (let i = 0; i < ks.length; i++) {
    if (cur == null || !isSafeKey(ks[i]) || !Object.prototype.hasOwnProperty.call(cur, ks[i])) return false;
    cur = cur[ks[i]];
  }
  return true;
}

export function hasIn(obj: unknown, path: Path): boolean {
  if (obj == null) return false;
  const ks = toPath(path);
  if (!ks.length) return false;
  let cur: any = obj;
  for (let i = 0; i < ks.length; i++) {
    if (cur == null || !isSafeKey(ks[i]) || !(ks[i] in Object(cur))) return false;
    cur = cur[ks[i]];
  }
  return true;
}

export function invert(obj: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  if (obj == null) return out;
  for (const [k, v] of Object.entries(obj)) {
    const sk = String(v);
    if (isSafeKey(sk)) out[sk] = k;
  }
  return out;
}

export function invertBy(obj: Record<string, unknown>, iter: (v: unknown) => string = (x) => String(x)): Record<string, string[]> {
  const fn = toIteratee(iter as any);
  const out: Record<string, string[]> = {};
  if (obj == null) return out;
  for (const [k, v] of Object.entries(obj)) {
    const sk = String(fn(v));
    if (isSafeKey(sk)) (out[sk] || (out[sk] = [])).push(k);
  }
  return out;
}

export const keys = (obj: unknown): string[] => (obj == null ? [] : Object.keys(Object(obj)));

export function keysIn(obj: unknown): string[] {
  const out: string[] = [];
  for (const k in Object(obj)) out.push(k);
  return out;
}

export function mapKeys<T extends Record<string, unknown>>(
  obj: T,
  iter: (val: T[keyof T], key: string, obj: T) => PropertyKey = ((_: unknown, k: string) => k) as any
): Record<string, T[keyof T]> {
  const fn = toIteratee(iter as any);
  const out: Record<string, T[keyof T]> = {};
  if (obj == null) return out;
  for (const [k, v] of Object.entries(obj)) {
    const nk = String(fn(v, k, obj));
    if (isSafeKey(nk)) out[nk] = v as T[keyof T];
  }
  return out;
}

export function mapValues<T extends Record<string, unknown>, R>(
  obj: T,
  iter: (val: T[keyof T], key: string, obj: T) => R = ((v: T[keyof T]) => v) as any
): Record<keyof T, R> {
  const fn = toIteratee(iter as any);
  const out = {} as Record<keyof T, R>;
  if (obj == null) return out;
  for (const [k, v] of Object.entries(obj)) {
    if (isSafeKey(k)) (out as any)[k] = fn(v, k, obj);
  }
  return out;
}

export function mergeWith<T extends object>(target: T, ...args: unknown[]): T {
  const customizer = typeof args[args.length - 1] === 'function' ? (args.pop() as any) : undefined;
  if (!isObjectLike(target)) return target;
  for (const src of args) {
    if (!isObjectLike(src)) continue;
    for (const k of Object.keys(src)) {
      if (!isSafeKey(k)) continue;
      const sv = src[k];
      const tv = (target as any)[k];
      if (customizer) {
        const res = customizer(tv, sv, k, target, src);
        if (res !== undefined) {
          (target as any)[k] = res;
          continue;
        }
      }
      if (Array.isArray(sv)) {
        (target as any)[k] = mergeWith(Array.isArray(tv) ? tv : [], sv, customizer);
      } else if (isPlainObject(sv)) {
        (target as any)[k] = mergeWith(isPlainObject(tv) ? tv : {}, sv, customizer);
      } else if (sv !== undefined) {
        (target as any)[k] = sv;
      }
    }
  }
  return target;
}

export const merge = <T extends object>(target: T, ...sources: object[]): T => mergeWith(target, ...sources);

export function pick<T extends object, K extends keyof T>(
  obj: T,
  ...paths: Array<K | Path | ReadonlyArray<K | Path>>
): Pick<T, K> {
  const out = {} as Pick<T, K>;
  if (obj == null) return out;
  const flat = paths.length === 1 && Array.isArray(paths[0]) ? paths[0] : paths.flat();
  for (let i = 0; i < flat.length; i++) {
    const p = flat[i] as Path;
    if (typeof p === 'string' && !p.includes('.') && !p.includes('[')) {
      if (isSafeKey(p) && p in Object(obj)) (out as any)[p] = (obj as any)[p];
      continue;
    }
    const ks = toPath(p);
    if (ks.length && hasIn(obj, ks)) baseSet(out as object, ks, baseGet(obj, ks));
  }
  return out;
}

export function pickBy<T extends Record<string, unknown>>(
  obj: T,
  pred: (val: unknown, key: string) => boolean = Boolean
): Partial<T> {
  const fn = toIteratee(pred as any);
  const out: Partial<T> = {};
  if (obj == null) return out;
  for (const [k, v] of Object.entries(obj)) if (isSafeKey(k) && fn(v, k)) (out as any)[k] = v;
  return out;
}

export function omit<T extends object, K extends keyof T>(
  obj: T,
  ...paths: Array<K | Path | ReadonlyArray<K | Path>>
): Partial<T> {
  if (obj == null) return {};
  const flat = paths.flat() as Path[];
  const simpleSet = new Set<string>();
  const deepPaths: Array<Array<string | symbol>> = [];
  for (const p of flat) {
    const ks = toPath(p);
    if (ks.length === 1) simpleSet.add(String(ks[0]));
    else if (ks.length > 1) deepPaths.push(ks);
  }
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (isSafeKey(k) && !simpleSet.has(k)) (out as any)[k] = v;
  }
  for (const ks of deepPaths) unset(out, ks);
  return out;
}

export function omitBy<T extends Record<string, unknown>>(
  obj: T,
  pred: (val: unknown, key: string) => boolean = Boolean
): Partial<T> {
  const fn = toIteratee(pred as any);
  return pickBy(obj, (v, k) => !fn(v, k));
}

export function result(obj: unknown, path: Path, defaultValue?: unknown): unknown {
  const val = baseGet(obj, path);
  const resolved = val === undefined ? defaultValue : val;
  if (typeof resolved === 'function') {
    const ks = toPath(path);
    const parent = ks.length > 1 ? baseGet(obj, ks.slice(0, -1)) : obj;
    return resolved.call(parent);
  }
  return resolved;
}

export const set = <T extends object>(obj: T, path: Path, value: unknown): T => baseSet(obj, path, value);
export const setWith = <T extends object>(
  obj: T,
  path: Path,
  value: unknown,
  customizer?: (nsValue: unknown, key: string | symbol, obj: object) => unknown
): T => baseSet(obj, path, value, customizer as any);

export function transform<T extends object, R = Record<string, unknown>>(
  obj: T,
  iter: (acc: R, val: any, key: any, obj: T) => unknown,
  acc?: R
): R {
  const isArr = Array.isArray(obj);
  const resultObj = (acc !== undefined ? acc : isArr ? [] : {}) as R;
  if (obj == null) return resultObj;
  const fn = toIteratee(iter as any);
  for (const [k, v] of Object.entries(obj)) {
    if (fn(resultObj, v, isArr ? Number(k) : k, obj) === false) break;
  }
  return resultObj;
}

export function unset(obj: unknown, path: Path): boolean {
  if (!isObjectLike(obj)) return false;
  const ks = toPath(path);
  if (!ks.length) return false;
  let cur: any = obj;
  for (let i = 0; i < ks.length - 1; i++) {
    if (!isSafeKey(ks[i])) return false;
    cur = cur?.[ks[i]];
    if (!isObjectLike(cur)) return false;
  }
  const lastKey = ks[ks.length - 1];
  if (!isSafeKey(lastKey)) return false;
  return delete cur[lastKey];
}

export function update<T extends object>(obj: T, path: Path, updater: ((val: any) => unknown) | unknown): T {
  return baseSet(obj, path, typeof updater === 'function' ? updater(baseGet(obj, path)) : updater);
}

export function updateWith<T extends object>(
  obj: T,
  path: Path,
  updater: ((val: any) => unknown) | unknown,
  customizer?: (nsValue: unknown, key: string | symbol, obj: object) => unknown
): T {
  return baseSet(obj, path, typeof updater === 'function' ? updater(baseGet(obj, path)) : updater, customizer as any);
}

export const values = <T = unknown>(obj: Record<string, T>): T[] => (obj == null ? [] : Object.values(Object(obj)));
export const valuesIn = <T = unknown>(obj: Record<string, T>): T[] => toPairsIn(obj).map(([, v]) => v);

/* ---------- Unique Modern Object Utilities ---------- */

/** Computes a shallow or deep structural diff between two objects: `{ added, removed, changed }`. */
export function diff(a: Record<string, unknown> = {}, b: Record<string, unknown> = {}): DiffResult {
  const added: Record<string, unknown> = {};
  const removed: Record<string, unknown> = {};
  const changed: DiffResult['changed'] = {};
  const keysA = isObjectLike(a) ? Object.keys(a) : [];
  const keysB = isObjectLike(b) ? Object.keys(b) : [];
  const setA = new Set(keysA);

  for (const k of keysB) {
    if (!isSafeKey(k)) continue;
    if (!setA.has(k)) {
      added[k] = b[k];
    } else if (!baseIsEqual(a[k], b[k])) {
      changed[k] =
        isPlainObject(a[k]) && isPlainObject(b[k])
          ? diff(a[k] as Record<string, unknown>, b[k] as Record<string, unknown>)
          : { from: a[k], to: b[k] };
    }
  }
  for (const k of keysA) {
    if (isSafeKey(k) && !Object.prototype.hasOwnProperty.call(b || {}, k)) removed[k] = a[k];
  }
  return { added, removed, changed };
}

/** Recursively removes null, undefined, empty strings, and optionally empty arrays/objects (great for API payloads). */
export function prune<T>(value: T, { removeEmptyStrings = true, removeEmptyContainers = true } = {}): T | undefined {
  if (Array.isArray(value)) {
    const cleaned = value
      .map((item) => prune(item, { removeEmptyStrings, removeEmptyContainers }))
      .filter((item) => item !== undefined);
    return (removeEmptyContainers && cleaned.length === 0 ? undefined : cleaned) as T | undefined;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (!isSafeKey(k)) continue;
      const cleaned = prune(v, { removeEmptyStrings, removeEmptyContainers });
      if (cleaned !== undefined) out[k] = cleaned;
    }
    return (removeEmptyContainers && Object.keys(out).length === 0 ? undefined : out) as T | undefined;
  }
  if (value === null || value === undefined) return undefined;
  if (removeEmptyStrings && (value as unknown) === '') return undefined;
  return value;
}

/** Flattens a nested plain object into dot-separated keys (`{ a: { b: 1 } } -> { 'a.b': 1 }`). */
export function flattenObject(obj: Record<string, unknown>, prefix = '', sep = '.'): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!isObjectLike(obj)) return out;
  for (const [k, v] of Object.entries(obj)) {
    if (!isSafeKey(k)) continue;
    const nextKey = prefix ? `${prefix}${sep}${k}` : k;
    if (isPlainObject(v) && Object.keys(v).length > 0) {
      Object.assign(out, flattenObject(v, nextKey, sep));
    } else {
      out[nextKey] = v;
    }
  }
  return out;
}

/** Expands a dot-separated flat object back into a nested object (`{ 'a.b': 1 } -> { a: { b: 1 } }`). */
export function unflattenObject(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!isObjectLike(obj)) return out;
  for (const [k, v] of Object.entries(obj)) baseSet(out, k, v);
  return out;
}

/** Recursively freezes an object and all nested arrays/objects. */
export function freezeDeep<T>(obj: T): Readonly<T> {
  if (!isObjectLike(obj) || Object.isFrozen(obj)) return obj;
  Object.freeze(obj);
  for (const k of Object.keys(obj)) freezeDeep(obj[k]);
  return obj;
}

/** Creates an updated immutable copy of nested objects or arrays via a clean draft callback. */
export function produce<T>(base: T, recipe: (draft: T) => void | T): T {
  const draft = baseCloneDeep(base);
  const res = recipe(draft);
  return res === undefined ? draft : (res as T);
}

const DEFAULT_SENSITIVE_RE = /^(password|pass|pwd|secret|token|apikey|api_key|authorization|auth|cookie|ssn|creditcard)$/i;

/** Recursively masks sensitive fields inside nested objects and arrays before logging or export. */
export function redact<T>(
  value: T,
  keys?: ReadonlyArray<string | RegExp> | ((key: string) => boolean),
  placeholder = '[REDACTED]',
  seen = new WeakSet<object>()
): T {
  if (!isObjectLike(value)) return value;
  if (seen.has(value)) return value;
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redact(item, keys, placeholder, seen)) as unknown as T;
  }
  if (!isPlainObject(value)) return value;

  const isSensitive = (k: string): boolean => {
    if (!keys) return DEFAULT_SENSITIVE_RE.test(k);
    if (typeof keys === 'function') return keys(k);
    return keys.some((pattern) => (pattern instanceof RegExp ? pattern.test(k) : pattern.toLowerCase() === k.toLowerCase()));
  };

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    if (!isSafeKey(k)) continue;
    out[k] = isSensitive(k) && !isPlainObject(v) && !Array.isArray(v) ? placeholder : redact(v, keys, placeholder, seen);
  }
  return out as T;
}

/** Recursively sorts object keys alphabetically for deterministic JSON output and cache keys. */
export function sortKeys<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => sortKeys(item)) as unknown as T;
  if (!isPlainObject(value)) return value;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(value).sort()) {
    if (isSafeKey(k)) out[k] = sortKeys(value[k]);
  }
  return out as T;
}

/** Immutably renames mapped object keys safely while blocking prototype-pollution properties. */
export function renameKeys<T extends Record<string, unknown>>(
  obj: T,
  keyMap: Record<string, string>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!isObjectLike(obj)) return out;
  for (const [k, v] of Object.entries(obj)) {
    if (!isSafeKey(k)) continue;
    const nextKey = Object.prototype.hasOwnProperty.call(keyMap, k) ? keyMap[k] : k;
    if (isSafeKey(nextKey)) out[nextKey] = v;
  }
  return out;
}
