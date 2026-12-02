import { baseCloneDeep, baseIsEqual, baseIsMatch, getTag, isArrayLike, isLength, isObjectLike, isPlainObject } from './internal/helpers.js';

export { isArrayLike, isLength, isPlainObject };

export const castArray = (...args) => (args.length === 0 ? [] : Array.isArray(args[0]) ? args[0] : [args[0]]);

export function clone(value) {
  if (!isObjectLike(value)) return value;
  if (Array.isArray(value)) return value.slice();
  if (value instanceof Date) return new Date(value.getTime());
  if (value instanceof RegExp) return new RegExp(value.source, value.flags);
  if (value instanceof Map) return new Map(value);
  if (value instanceof Set) return new Set(value);
  return { ...value };
}

export const cloneWith = (value, customizer) => {
  if (!customizer) return clone(value);
  const res = customizer(value);
  return res !== undefined ? res : clone(value);
};

export const cloneDeep = (value) => baseCloneDeep(value);

export const cloneDeepWith = (value, customizer) => baseCloneDeep(value, customizer);

export const conformsTo = (obj, source) => {
  if (!isObjectLike(source)) return true;
  if (!isObjectLike(obj)) return false;
  return Object.keys(source).every((k) => typeof source[k] === 'function' && Boolean(source[k](obj[k])));
};

export const eq = (a, b) => Object.is(a, b) || (a === 0 && b === 0);
export const gt = (a, b) => a > b;
export const gte = (a, b) => a >= b;
export const lt = (a, b) => a < b;
export const lte = (a, b) => a <= b;

export const isArguments = (v) => getTag(v) === '[object Arguments]';
export const isArray = Array.isArray;
export const isArrayBuffer = (v) => v instanceof ArrayBuffer;
export const isArrayLikeObject = (v) => isObjectLike(v) && isArrayLike(v);
export const isBoolean = (v) => typeof v === 'boolean' || getTag(v) === '[object Boolean]';
export const isDate = (v) => v instanceof Date || getTag(v) === '[object Date]';
export const isElement = (v) => isObjectLike(v) && v.nodeType === 1 && !isPlainObject(v);

export function isEmpty(v) {
  if (v == null) return true;
  if (Array.isArray(v) || typeof v === 'string' || isArguments(v)) return v.length === 0;
  if (v instanceof Map || v instanceof Set) return v.size === 0;
  if (isArrayLike(v) && typeof v.splice === 'function') return v.length === 0;
  if (isObjectLike(v)) return Object.keys(v).length === 0;
  return true;
}

export const isEqual = (a, b) => baseIsEqual(a, b);
export const isEqualWith = (a, b, customizer) => baseIsEqual(a, b, customizer);
export const isError = (v) => v instanceof Error || getTag(v) === '[object Error]';
export const isFinite = (v) => Number.isFinite(v);
export const isFunction = (v) => typeof v === 'function';
export const isInteger = (v) => Number.isInteger(v);
export const isMap = (v) => v instanceof Map || getTag(v) === '[object Map]';
export const isMatch = (obj, src) => baseIsMatch(obj, src);
export const isMatchWith = (obj, src, customizer) => baseIsMatch(obj, src, customizer);
export const isNaN = (v) => typeof v === 'number' && Number.isNaN(v);
export const isNative = (v) => typeof v === 'function' && /\[native code\]/.test(Function.prototype.toString.call(v));
export const isNil = (v) => v == null;
export const isNull = (v) => v === null;
export const isNumber = (v) => typeof v === 'number' || getTag(v) === '[object Number]';
export const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
export { isObjectLike };
export const isRegExp = (v) => v instanceof RegExp || getTag(v) === '[object RegExp]';
export const isSafeInteger = (v) => Number.isSafeInteger(v);
export const isSet = (v) => v instanceof Set || getTag(v) === '[object Set]';
export const isString = (v) => typeof v === 'string' || getTag(v) === '[object String]';
export const isSymbol = (v) => typeof v === 'symbol';
export const isTypedArray = (v) => ArrayBuffer.isView(v) && !(v instanceof DataView);
export const isUndefined = (v) => v === undefined;
export const isWeakMap = (v) => v instanceof WeakMap;
export const isWeakSet = (v) => v instanceof WeakSet;

export function toArray(v) {
  if (v == null) return [];
  if (Array.isArray(v)) return v.slice();
  if (typeof v === 'string') return Array.from(v);
  if (typeof v[Symbol.iterator] === 'function') return Array.from(v);
  if (isArrayLike(v)) return Array.prototype.slice.call(v);
  if (isObjectLike(v)) return Object.values(v);
  return [];
}

export function toNumber(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'symbol') return NaN;
  if (isObjectLike(v)) {
    const val = typeof v.valueOf === 'function' ? v.valueOf() : v;
    v = isObjectLike(val) ? String(val) : val;
  }
  if (typeof v !== 'string') return v === 0 ? v : +v;
  const trimmed = v.trim();
  if (/^0b[01]+$/i.test(trimmed)) return parseInt(trimmed.slice(2), 2);
  if (/^0o[0-7]+$/i.test(trimmed)) return parseInt(trimmed.slice(2), 8);
  if (/^[-+]0x[0-9a-f]+$/i.test(trimmed)) return NaN;
  return +trimmed;
}

export function toFinite(v) {
  if (!v) return v === 0 ? v : 0;
  const num = toNumber(v);
  if (num === Infinity || num === -Infinity) return (num < 0 ? -1 : 1) * Number.MAX_VALUE;
  return num === num ? num : 0;
}

export function toInteger(v) {
  const num = toFinite(v);
  const rem = num % 1;
  return num === num ? (rem ? num - rem : num) : 0;
}

export const toLength = (v) => {
  if (!v) return 0;
  const len = toInteger(v);
  return len < 0 ? 0 : Math.min(len, 4294967295);
};

export const toSafeInteger = (v) => {
  const num = toInteger(v);
  if (num > Number.MAX_SAFE_INTEGER) return Number.MAX_SAFE_INTEGER;
  if (num < Number.MIN_SAFE_INTEGER) return Number.MIN_SAFE_INTEGER;
  return num;
};

export function toPlainObject(v) {
  if (!isObjectLike(v)) return {};
  const out = {};
  for (const key in v) out[key] = v[key];
  return out;
}

export function toString(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map((item) => (item == null ? '' : toString(item))).join(',');
  const res = String(v);
  return res === '0' && Object.is(v, -0) ? '-0' : res;
}

/* ---------- Unique Modern Helpers ---------- */

/** TypeScript type guard: true when value is neither null nor undefined. */
export const isDefined = (v) => v !== null && v !== undefined;

/** True when value is a non-empty string (ignoring whitespace), non-empty array, or non-empty collection/object. */
export const isNonEmpty = (v) => {
  if (typeof v === 'string') return v.trim().length > 0;
  return !isEmpty(v);
};

/** Parses JSON safely without throwing, returning `fallback` on invalid input. */
export function safeJsonParse(str, fallback = null) {
  if (typeof str !== 'string') return fallback;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}
