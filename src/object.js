import { baseGet, baseIsEqual, baseSet, isObjectLike, isPlainObject, isSafeKey, toIteratee, toPath } from './internal/helpers.js';

export function assign(target, ...sources) {
  if (!isObjectLike(target)) return target;
  for (const src of sources) {
    if (!isObjectLike(src)) continue;
    for (const k of Object.keys(src)) if (isSafeKey(k)) target[k] = src[k];
  }
  return target;
}

export function assignIn(target, ...sources) {
  if (!isObjectLike(target)) return target;
  for (const src of sources) {
    if (!isObjectLike(src)) continue;
    for (const k in src) if (isSafeKey(k)) target[k] = src[k];
  }
  return target;
}
export const extend = assignIn;

export const at = (obj, ...paths) => paths.flat().map((p) => baseGet(obj, p));

export function defaults(target, ...sources) {
  if (!isObjectLike(target)) return target;
  for (const src of sources) {
    if (!isObjectLike(src)) continue;
    for (const k in src) {
      if (isSafeKey(k) && target[k] === undefined) target[k] = src[k];
    }
  }
  return target;
}

export function defaultsDeep(target, ...sources) {
  if (!isObjectLike(target)) return target;
  for (const src of sources) {
    if (!isObjectLike(src)) continue;
    for (const k of Object.keys(src)) {
      if (!isSafeKey(k)) continue;
      if (target[k] === undefined) {
        target[k] = isPlainObject(src[k]) ? defaultsDeep({}, src[k]) : src[k];
      } else if (isPlainObject(target[k]) && isPlainObject(src[k])) {
        defaultsDeep(target[k], src[k]);
      }
    }
  }
  return target;
}

export const toPairs = (obj) => {
  if (obj == null) return [];
  if (obj instanceof Map || obj instanceof Set) return Array.from(obj.entries());
  return Object.entries(obj);
};
export const entries = toPairs;

export function toPairsIn(obj) {
  if (obj == null) return [];
  if (obj instanceof Map || obj instanceof Set) return Array.from(obj.entries());
  const out = [];
  for (const k in obj) out.push([k, obj[k]]);
  return out;
}
export const entriesIn = toPairsIn;

export function findKey(obj, pred) {
  if (!isObjectLike(obj)) return undefined;
  const fn = toIteratee(pred);
  for (const k of Object.keys(obj)) if (fn(obj[k], k, obj)) return k;
  return undefined;
}

export function findLastKey(obj, pred) {
  if (!isObjectLike(obj)) return undefined;
  const fn = toIteratee(pred);
  const ks = Object.keys(obj);
  for (let i = ks.length - 1; i >= 0; i--) if (fn(obj[ks[i]], ks[i], obj)) return ks[i];
  return undefined;
}

export function forIn(obj, iter) {
  const fn = toIteratee(iter);
  for (const k in obj) if (fn(obj[k], k, obj) === false) break;
  return obj;
}

export function forOwn(obj, iter) {
  if (obj == null) return obj;
  const fn = toIteratee(iter);
  for (const k of Object.keys(obj)) if (fn(obj[k], k, obj) === false) break;
  return obj;
}

export const functions = (obj) => (obj == null ? [] : Object.keys(obj).filter((k) => typeof obj[k] === 'function'));

export function functionsIn(obj) {
  const out = [];
  for (const k in obj) if (typeof obj[k] === 'function') out.push(k);
  return out;
}

export const get = (obj, path, defaultValue) => baseGet(obj, path, defaultValue);

export function has(obj, path) {
  if (obj == null) return false;
  const ks = toPath(path);
  if (!ks.length) return false;
  let cur = obj;
  for (let i = 0; i < ks.length; i++) {
    if (cur == null || !isSafeKey(ks[i]) || !Object.prototype.hasOwnProperty.call(cur, ks[i])) return false;
    cur = cur[ks[i]];
  }
  return true;
}

export function hasIn(obj, path) {
  if (obj == null) return false;
  const ks = toPath(path);
  if (!ks.length) return false;
  let cur = obj;
  for (let i = 0; i < ks.length; i++) {
    if (cur == null || !isSafeKey(ks[i]) || !(ks[i] in Object(cur))) return false;
    cur = cur[ks[i]];
  }
  return true;
}

export function invert(obj) {
  const out = {};
  if (obj == null) return out;
  for (const [k, v] of Object.entries(obj)) {
    const sk = String(v);
    if (isSafeKey(sk)) out[sk] = k;
  }
  return out;
}

export function invertBy(obj, iter = (x) => x) {
  const fn = toIteratee(iter);
  const out = {};
  if (obj == null) return out;
  for (const [k, v] of Object.entries(obj)) {
    const sk = String(fn(v));
    if (isSafeKey(sk)) (out[sk] || (out[sk] = [])).push(k);
  }
  return out;
}

export const keys = (obj) => (obj == null ? [] : Object.keys(Object(obj)));

export function keysIn(obj) {
  const out = [];
  for (const k in Object(obj)) out.push(k);
  return out;
}

export function mapKeys(obj, iter = (_, k) => k) {
  const fn = toIteratee(iter);
  const out = {};
  if (obj == null) return out;
  for (const [k, v] of Object.entries(obj)) {
    const nk = String(fn(v, k, obj));
    if (isSafeKey(nk)) out[nk] = v;
  }
  return out;
}

export function mapValues(obj, iter = (v) => v) {
  const fn = toIteratee(iter);
  const out = {};
  if (obj == null) return out;
  for (const [k, v] of Object.entries(obj)) {
    if (isSafeKey(k)) out[k] = fn(v, k, obj);
  }
  return out;
}

export function mergeWith(target, ...args) {
  const customizer = typeof args[args.length - 1] === 'function' ? args.pop() : undefined;
  if (!isObjectLike(target)) return target;
  for (const src of args) {
    if (!isObjectLike(src)) continue;
    for (const k of Object.keys(src)) {
      if (!isSafeKey(k)) continue;
      const sv = src[k];
      const tv = target[k];
      if (customizer) {
        const res = customizer(tv, sv, k, target, src);
        if (res !== undefined) {
          target[k] = res;
          continue;
        }
      }
      if (Array.isArray(sv)) {
        target[k] = mergeWith(Array.isArray(tv) ? tv : [], sv, customizer);
      } else if (isPlainObject(sv)) {
        target[k] = mergeWith(isPlainObject(tv) ? tv : {}, sv, customizer);
      } else if (sv !== undefined) {
        target[k] = sv;
      }
    }
  }
  return target;
}

export const merge = (target, ...sources) => mergeWith(target, ...sources);

export function pick(obj, ...paths) {
  const out = {};
  if (obj == null) return out;
  const flat = paths.length === 1 && Array.isArray(paths[0]) ? paths[0] : paths.flat();
  for (let i = 0; i < flat.length; i++) {
    const p = flat[i];
    if (typeof p === 'string' && !p.includes('.') && !p.includes('[')) {
      if (isSafeKey(p) && p in Object(obj)) out[p] = obj[p];
      continue;
    }
    const ks = toPath(p);
    if (ks.length && hasIn(obj, ks)) baseSet(out, ks, baseGet(obj, ks));
  }
  return out;
}

export function pickBy(obj, pred = Boolean) {
  const fn = toIteratee(pred);
  const out = {};
  if (obj == null) return out;
  for (const [k, v] of Object.entries(obj)) if (isSafeKey(k) && fn(v, k)) out[k] = v;
  return out;
}

export function omit(obj, ...paths) {
  if (obj == null) return {};
  const flat = paths.flat();
  const simpleSet = new Set();
  const deepPaths = [];
  for (const p of flat) {
    const ks = toPath(p);
    if (ks.length === 1) simpleSet.add(String(ks[0]));
    else if (ks.length > 1) deepPaths.push(ks);
  }
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (isSafeKey(k) && !simpleSet.has(k)) out[k] = v;
  }
  for (const ks of deepPaths) unset(out, ks);
  return out;
}

export function omitBy(obj, pred = Boolean) {
  const fn = toIteratee(pred);
  return pickBy(obj, (v, k) => !fn(v, k));
}

export function result(obj, path, defaultValue) {
  const val = baseGet(obj, path);
  const resolved = val === undefined ? defaultValue : val;
  if (typeof resolved === 'function') {
    const ks = toPath(path);
    const parent = ks.length > 1 ? baseGet(obj, ks.slice(0, -1)) : obj;
    return resolved.call(parent);
  }
  return resolved;
}

export const set = (obj, path, value) => baseSet(obj, path, value);
export const setWith = (obj, path, value, customizer) => baseSet(obj, path, value, customizer);

export function transform(obj, iter, acc) {
  const isArr = Array.isArray(obj);
  const resultObj = acc !== undefined ? acc : isArr ? [] : {};
  if (obj == null) return resultObj;
  const fn = toIteratee(iter);
  for (const [k, v] of Object.entries(obj)) {
    if (fn(resultObj, v, isArr ? Number(k) : k, obj) === false) break;
  }
  return resultObj;
}

export function unset(obj, path) {
  if (!isObjectLike(obj)) return false;
  const ks = toPath(path);
  if (!ks.length) return false;
  let cur = obj;
  for (let i = 0; i < ks.length - 1; i++) {
    if (!isSafeKey(ks[i])) return false;
    cur = cur?.[ks[i]];
    if (!isObjectLike(cur)) return false;
  }
  const lastKey = ks[ks.length - 1];
  if (!isSafeKey(lastKey)) return false;
  return delete cur[lastKey];
}

export function update(obj, path, updater) {
  return baseSet(obj, path, typeof updater === 'function' ? updater(baseGet(obj, path)) : updater);
}

export function updateWith(obj, path, updater, customizer) {
  return baseSet(obj, path, typeof updater === 'function' ? updater(baseGet(obj, path)) : updater, customizer);
}

export const values = (obj) => (obj == null ? [] : Object.values(Object(obj)));
export const valuesIn = (obj) => toPairsIn(obj).map(([, v]) => v);

/* ---------- Unique Modern Object Utilities ---------- */

/** Computes a shallow or deep structural diff between two objects: `{ added, removed, changed }`. */
export function diff(a = {}, b = {}) {
  const added = {};
  const removed = {};
  const changed = {};
  const keysA = isObjectLike(a) ? Object.keys(a) : [];
  const keysB = isObjectLike(b) ? Object.keys(b) : [];
  const setA = new Set(keysA);

  for (const k of keysB) {
    if (!isSafeKey(k)) continue;
    if (!setA.has(k)) {
      added[k] = b[k];
    } else if (!baseIsEqual(a[k], b[k])) {
      changed[k] = isPlainObject(a[k]) && isPlainObject(b[k]) ? diff(a[k], b[k]) : { from: a[k], to: b[k] };
    }
  }
  for (const k of keysA) {
    if (isSafeKey(k) && !Object.prototype.hasOwnProperty.call(b || {}, k)) removed[k] = a[k];
  }
  return { added, removed, changed };
}

/** Recursively removes null, undefined, empty strings, and optionally empty arrays/objects (great for API payloads). */
export function prune(value, { removeEmptyStrings = true, removeEmptyContainers = true } = {}) {
  if (Array.isArray(value)) {
    const cleaned = value
      .map((item) => prune(item, { removeEmptyStrings, removeEmptyContainers }))
      .filter((item) => item !== undefined);
    return removeEmptyContainers && cleaned.length === 0 ? undefined : cleaned;
  }
  if (isPlainObject(value)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (!isSafeKey(k)) continue;
      const cleaned = prune(v, { removeEmptyStrings, removeEmptyContainers });
      if (cleaned !== undefined) out[k] = cleaned;
    }
    return removeEmptyContainers && Object.keys(out).length === 0 ? undefined : out;
  }
  if (value === null || value === undefined) return undefined;
  if (removeEmptyStrings && value === '') return undefined;
  return value;
}

/** Flattens a nested plain object into dot-separated keys (`{ a: { b: 1 } } -> { 'a.b': 1 }`). */
export function flattenObject(obj, prefix = '', sep = '.') {
  const out = {};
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
export function unflattenObject(obj) {
  const out = {};
  if (!isObjectLike(obj)) return out;
  for (const [k, v] of Object.entries(obj)) baseSet(out, k, v);
  return out;
}

/** Recursively freezes an object and all nested arrays/objects. */
export function freezeDeep(obj) {
  if (!isObjectLike(obj) || Object.isFrozen(obj)) return obj;
  Object.freeze(obj);
  for (const k of Object.keys(obj)) freezeDeep(obj[k]);
  return obj;
}
