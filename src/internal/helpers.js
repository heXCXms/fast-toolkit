/** @internal Shared low-level helpers kept compact for minimal bundle size. */

export const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const isSafeKey = (key) => !UNSAFE_KEYS.has(String(key));

export const getTag = (v) => Object.prototype.toString.call(v);

export const isObjectLike = (v) => v !== null && typeof v === 'object';

export const isLength = (v) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER;

export const isArrayLike = (v) => v != null && typeof v !== 'function' && isLength(v.length);

export const isPlainObject = (v) => {
  if (!isObjectLike(v) || getTag(v) !== '[object Object]') return false;
  const proto = Object.getPrototypeOf(v);
  return proto === null || proto === Object.prototype;
};

const PATH_RE = /[^.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g;

/** Converts a dot/bracket path string or array into an array of keys. */
export function toPath(path) {
  if (Array.isArray(path)) return path.map((k) => (typeof k === 'symbol' ? k : String(k)));
  if (path == null) return [];
  if (typeof path === 'symbol') return [path];
  const str = String(path);
  if (!str) return [];
  const res = [];
  if (str.charCodeAt(0) === 46 /* '.' */) res.push('');
  str.replace(PATH_RE, (match, num, quote, sub) => {
    res.push(quote ? sub.replace(/\\(\\)?/g, '$1') : num !== undefined ? num : match);
  });
  return res;
}

/** Safely reads a nested property path on an object. */
export function baseGet(obj, path, defaultValue) {
  if (obj == null) return defaultValue;
  if (typeof path === 'string' && !path.includes('.') && !path.includes('[')) {
    if (!isSafeKey(path)) return defaultValue;
    const v = obj[path];
    return v === undefined ? defaultValue : v;
  }
  const keys = Array.isArray(path) ? path : toPath(path);
  let cur = obj;
  for (let i = 0; i < keys.length; i++) {
    if (cur == null) return defaultValue;
    const key = keys[i];
    if (!isSafeKey(key)) return defaultValue;
    cur = cur[key];
  }
  return cur === undefined ? defaultValue : cur;
}

/** Safely writes a nested property path on an object, blocking prototype pollution. */
export function baseSet(obj, path, value, customizer) {
  if (!isObjectLike(obj) && typeof obj !== 'function') return obj;
  const keys = toPath(path);
  let cur = obj;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (!isSafeKey(key)) return obj;
    let nextVal = value;
    if (i !== keys.length - 1) {
      const existing = cur[key];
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
    cur[key] = nextVal;
    cur = cur[key];
  }
  return obj;
}

/** Deep structural equality check supporting primitives, Dates, RegExps, Maps, Sets, Arrays, and circular refs. */
export function baseIsEqual(a, b, customizer, seen) {
  if (customizer) {
    const res = customizer(a, b);
    if (res !== undefined) return Boolean(res);
  }
  if (Object.is(a, b)) return true;
  if (!isObjectLike(a) || !isObjectLike(b)) return false;

  const tagA = getTag(a);
  const tagB = getTag(b);
  if (tagA !== tagB) return false;

  if (tagA === '[object Date]') return Object.is(a.getTime(), b.getTime());
  if (tagA === '[object RegExp]') return a.source === b.source && a.flags === b.flags;

  seen = seen || new WeakMap();
  if (seen.get(a) === b) return true;
  seen.set(a, b);

  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!baseIsEqual(a[i], b[i], customizer, seen)) return false;
    }
    return true;
  }

  if (a instanceof Map) {
    if (a.size !== b.size) return false;
    for (const [k, v] of a) {
      if (!b.has(k) || !baseIsEqual(v, b.get(k), customizer, seen)) return false;
    }
    return true;
  }

  if (a instanceof Set) {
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

  if (ArrayBuffer.isView(a)) {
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
export function baseIsMatch(obj, src, customizer) {
  if (obj === src) return true;
  if (src == null || !isObjectLike(src)) return baseIsEqual(obj, src, customizer);
  if (obj == null) return false;
  const keys = Object.keys(src);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (!isSafeKey(k)) continue;
    const sv = src[k];
    const ov = obj[k];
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

/** Converts Lodash-style shorthand iteratees (fn, 'path', ['path', val], { match }) into functions. */
export function toIteratee(iter) {
  if (iter == null) return (v) => v;
  if (typeof iter === 'function') return iter;
  if (typeof iter === 'string' || typeof iter === 'number' || typeof iter === 'symbol') {
    const simple = typeof iter !== 'string' || (!iter.includes('.') && !iter.includes('['));
    if (simple) {
      return isSafeKey(iter) ? (obj) => (obj == null ? undefined : obj[iter]) : () => undefined;
    }
    const path = toPath(iter);
    return (obj) => baseGet(obj, path);
  }
  if (Array.isArray(iter)) {
    const [path, val] = iter;
    return (obj) => baseIsEqual(baseGet(obj, path), val);
  }
  if (isObjectLike(iter)) {
    return (obj) => baseIsMatch(obj, iter);
  }
  return (v) => v;
}

/** Safe deep clone supporting circular refs, Map, Set, Date, RegExp, TypedArrays, and Arrays. */
export function baseCloneDeep(value, customizer, seen) {
  if (customizer) {
    const custom = customizer(value);
    if (custom !== undefined) return custom;
  }
  if (!isObjectLike(value)) return value;
  const tag = getTag(value);
  if (tag === '[object Date]') return new Date(value.getTime());
  if (tag === '[object RegExp]') return new RegExp(value.source, value.flags);
  if (tag === '[object ArrayBuffer]') return value.slice(0);
  if (ArrayBuffer.isView(value)) {
    if (tag === '[object DataView]') return new DataView(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
    return new value.constructor(value);
  }

  seen = seen || new WeakMap();
  if (seen.has(value)) return seen.get(value);

  if (Array.isArray(value)) {
    const out = new Array(value.length);
    seen.set(value, out);
    for (let i = 0; i < value.length; i++) {
      out[i] = baseCloneDeep(value[i], customizer, seen);
    }
    return out;
  }
  if (value instanceof Map) {
    const out = new Map();
    seen.set(value, out);
    for (const [k, v] of value) out.set(baseCloneDeep(k, customizer, seen), baseCloneDeep(v, customizer, seen));
    return out;
  }
  if (value instanceof Set) {
    const out = new Set();
    seen.set(value, out);
    for (const v of value) out.add(baseCloneDeep(v, customizer, seen));
    return out;
  }

  const proto = Object.getPrototypeOf(value);
  const out = proto === null ? Object.create(null) : {};
  seen.set(value, out);
  const keys = Object.keys(value);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (!isSafeKey(k)) continue;
    out[k] = baseCloneDeep(value[k], customizer, seen);
  }
  return out;
}
