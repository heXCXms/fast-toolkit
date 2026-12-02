import { baseGet, baseIsMatch, isSafeKey, toIteratee, toPath } from './internal/helpers.js';

export { toPath };

export function attempt(fn, ...args) {
  try {
    return fn(...args);
  } catch (err) {
    return err instanceof Error ? err : new Error(String(err));
  }
}

export function cond(pairs = []) {
  const compiled = pairs.map(([pred, transform]) => [toIteratee(pred), transform]);
  return function (...args) {
    for (const [pred, transform] of compiled) {
      if (pred.apply(this, args)) return transform.apply(this, args);
    }
  };
}

export const conforms = (source) => (obj) => {
  if (obj == null) return false;
  return Object.keys(source).every((k) => typeof source[k] === 'function' && Boolean(source[k](obj[k])));
};

export const constant = (value) => () => value;
export const defaultTo = (value, defaultValue) => (value == null || Number.isNaN(value) ? defaultValue : value);

export const flow = (...funcs) => {
  const fns = funcs.flat();
  return function (...args) {
    if (!fns.length) return args[0];
    let result = fns[0].apply(this, args);
    for (let i = 1; i < fns.length; i++) result = fns[i].call(this, result);
    return result;
  };
};

export const flowRight = (...funcs) => flow(...funcs.flat().reverse());
export const identity = (value) => value;
export const iteratee = (value) => toIteratee(value);
export const matches = (source) => (obj) => baseIsMatch(obj, source);
export const matchesProperty = (path, srcValue) => toIteratee([path, srcValue]);

export const method = (path, ...args) => (obj) => {
  const fn = baseGet(obj, path);
  return typeof fn === 'function' ? fn.apply(obj, args) : undefined;
};

export const methodOf = (obj, ...args) => (path) => {
  const fn = baseGet(obj, path);
  return typeof fn === 'function' ? fn.apply(obj, args) : undefined;
};

export const noop = () => {};
export const nthArg = (n = 0) => (...args) => args.at(Math.trunc(n));

export const over = (...iteratees) => {
  const fns = iteratees.flat().map(toIteratee);
  return function (...args) {
    return fns.map((fn) => fn.apply(this, args));
  };
};

export const overEvery = (...predicates) => {
  const fns = predicates.flat().map(toIteratee);
  return function (...args) {
    return fns.every((fn) => Boolean(fn.apply(this, args)));
  };
};

export const overSome = (...predicates) => {
  const fns = predicates.flat().map(toIteratee);
  return function (...args) {
    return fns.some((fn) => Boolean(fn.apply(this, args)));
  };
};

export const property = (path) => (obj) => baseGet(obj, path);
export const propertyOf = (obj) => (path) => baseGet(obj, path);

export function range(start, end, step) {
  if (end === undefined) {
    end = start;
    start = 0;
  }
  const s = step === undefined ? (start < end ? 1 : -1) : step;
  if (s === 0) return Array(Math.max(0, Math.ceil(Math.abs(end - start)))).fill(start);
  const len = Math.max(Math.ceil((end - start) / s), 0);
  const out = new Array(len);
  for (let i = 0; i < len; i++) out[i] = start + i * s;
  return out;
}

export const rangeRight = (start, end, step) => range(start, end, step).reverse();

export const stubArray = () => [];
export const stubFalse = () => false;
export const stubObject = () => ({});
export const stubString = () => '';
export const stubTrue = () => true;

export function times(n, iter = identity) {
  const count = Math.max(0, Math.trunc(n));
  const fn = toIteratee(iter);
  const out = new Array(count);
  for (let i = 0; i < count; i++) out[i] = fn(i);
  return out;
}

let idCounter = 0;
export const uniqueId = (prefix = '') => `${prefix}${++idCounter}`;

/* ---------- Unique Modern Helpers ---------- */

/** Throws an Error with `message` if `condition` is falsy (acts as a TypeScript `asserts` guard). */
export function invariant(condition, message = 'Invariant failed') {
  if (!condition) throw new Error(typeof message === 'function' ? message() : message);
}

/** Exhaustive switch/union helper for TypeScript (`never`). */
export function assertNever(value, message = `Unexpected value: ${String(value)}`) {
  throw new Error(message);
}

/** Parses URL query strings into a clean plain object (collapsing repeated keys into arrays). */
export function parseQuery(input = '') {
  const str = String(input ?? '');
  const query = str.includes('?') ? str.slice(str.indexOf('?') + 1) : str;
  const params = new URLSearchParams(query.startsWith('#') ? query.slice(1) : query);
  const out = {};
  for (const [k, v] of params.entries()) {
    if (!isSafeKey(k)) continue;
    if (Object.prototype.hasOwnProperty.call(out, k)) {
      out[k] = Array.isArray(out[k]) ? [...out[k], v] : [out[k], v];
    } else {
      out[k] = v;
    }
  }
  return out;
}

/** Serializes an object into a URL query string, skipping `null` and `undefined` values. */
export function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) {
    if (v == null) continue;
    if (Array.isArray(v)) v.forEach((item) => item != null && sp.append(k, String(item)));
    else sp.append(k, String(v));
  }
  return sp.toString();
}
