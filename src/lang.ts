import { baseCloneDeep, baseIsEqual, baseIsMatch, getTag, isArrayLike, isLength, isObjectLike, isPlainObject, isSafeKey } from './internal/helpers.ts';

export { isArrayLike, isLength, isPlainObject };

export const castArray = <T>(...args: Array<T | T[]>): T[] =>
  args.length === 0 ? [] : Array.isArray(args[0]) ? args[0] : [args[0]];

export function clone<T>(value: T): T {
  if (!isObjectLike(value)) return value;
  if (Array.isArray(value)) return value.slice() as T;
  if (value instanceof Date) return new Date(value.getTime()) as T;
  if (value instanceof RegExp) return new RegExp(value.source, value.flags) as T;
  if (value instanceof Map) return new Map(value) as T;
  if (value instanceof Set) return new Set(value) as T;
  return { ...value };
}

export const cloneWith = <T>(value: T, customizer?: (value: T) => unknown): T => {
  if (!customizer) return clone(value);
  const res = customizer(value);
  return res !== undefined ? (res as T) : clone(value);
};

export const cloneDeep = <T>(value: T): T => baseCloneDeep(value);

export const cloneDeepWith = <T>(value: T, customizer?: (value: unknown) => unknown): T => baseCloneDeep(value, customizer);

export const conformsTo = (obj: Record<string, unknown>, source: Record<string, (val: unknown) => boolean>): boolean => {
  if (!isObjectLike(source)) return true;
  if (!isObjectLike(obj)) return false;
  return Object.keys(source).every((k) => typeof source[k] === 'function' && Boolean(source[k](obj[k])));
};

export const eq = (a: unknown, b: unknown): boolean => Object.is(a, b) || (a === 0 && b === 0);
export const gt = (a: any, b: any): boolean => a > b;
export const gte = (a: any, b: any): boolean => a >= b;
export const lt = (a: any, b: any): boolean => a < b;
export const lte = (a: any, b: any): boolean => a <= b;

export const isArguments = (v: unknown): boolean => getTag(v) === '[object Arguments]';
export const isArray = Array.isArray;
export const isArrayBuffer = (v: unknown): v is ArrayBuffer => v instanceof ArrayBuffer;
export const isArrayLikeObject = (v: unknown): boolean => isObjectLike(v) && isArrayLike(v);
export const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean' || getTag(v) === '[object Boolean]';
export const isDate = (v: unknown): v is Date => v instanceof Date || getTag(v) === '[object Date]';
export const isElement = (v: unknown): boolean => isObjectLike(v) && (v as any).nodeType === 1 && !isPlainObject(v);

export function isEmpty(v: unknown): boolean {
  if (v == null) return true;
  if (Array.isArray(v) || typeof v === 'string' || isArguments(v)) return (v as any).length === 0;
  if (v instanceof Map || v instanceof Set) return v.size === 0;
  if (isArrayLike(v) && typeof (v as any).splice === 'function') return (v as any).length === 0;
  if (isObjectLike(v)) return Object.keys(v).length === 0;
  return true;
}

export const isEqual = (a: unknown, b: unknown): boolean => baseIsEqual(a, b);
export const isEqualWith = (a: unknown, b: unknown, customizer?: (a: unknown, b: unknown) => boolean | undefined): boolean =>
  baseIsEqual(a, b, customizer);
export const isError = (v: unknown): v is Error => v instanceof Error || getTag(v) === '[object Error]';
export const isFinite = (v: unknown): v is number => Number.isFinite(v);
export const isFunction = (v: unknown): v is (...args: any[]) => any => typeof v === 'function';
export const isInteger = (v: unknown): v is number => Number.isInteger(v);
export const isMap = (v: unknown): v is Map<unknown, unknown> => v instanceof Map || getTag(v) === '[object Map]';
export const isMatch = (obj: unknown, src: unknown): boolean => baseIsMatch(obj, src);
export const isMatchWith = (
  obj: unknown,
  src: unknown,
  customizer?: (ov: unknown, sv: unknown, k: string, obj: any, src: any) => boolean | undefined
): boolean => baseIsMatch(obj, src, customizer);
export const isNaN = (v: unknown): boolean => typeof v === 'number' && Number.isNaN(v);
export const isNative = (v: unknown): boolean =>
  typeof v === 'function' && /\[native code\]/.test(Function.prototype.toString.call(v));
export const isNil = (v: unknown): v is null | undefined => v == null;
export const isNull = (v: unknown): v is null => v === null;
export const isNumber = (v: unknown): v is number => typeof v === 'number' || getTag(v) === '[object Number]';
export const isObject = (v: unknown): v is object => v !== null && (typeof v === 'object' || typeof v === 'function');
export { isObjectLike };
export const isRegExp = (v: unknown): v is RegExp => v instanceof RegExp || getTag(v) === '[object RegExp]';
export const isSafeInteger = (v: unknown): v is number => Number.isSafeInteger(v);
export const isSet = (v: unknown): v is Set<unknown> => v instanceof Set || getTag(v) === '[object Set]';
export const isString = (v: unknown): v is string => typeof v === 'string' || getTag(v) === '[object String]';
export const isSymbol = (v: unknown): v is symbol => typeof v === 'symbol';
export const isTypedArray = (v: unknown): boolean => ArrayBuffer.isView(v) && !(v instanceof DataView);
export const isUndefined = (v: unknown): v is undefined => v === undefined;
export const isWeakMap = (v: unknown): v is WeakMap<object, unknown> => v instanceof WeakMap;
export const isWeakSet = (v: unknown): v is WeakSet<object> => v instanceof WeakSet;

export function toArray(v: unknown): unknown[] {
  if (v == null) return [];
  if (Array.isArray(v)) return v.slice();
  if (typeof v === 'string') return Array.from(v);
  if (typeof (v as any)[Symbol.iterator] === 'function') return Array.from(v as Iterable<unknown>);
  if (isArrayLike(v)) return Array.prototype.slice.call(v);
  if (isObjectLike(v)) return Object.values(v);
  return [];
}

export function toNumber(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'symbol') return NaN;
  if (isObjectLike(v)) {
    const val = typeof (v as any).valueOf === 'function' ? (v as any).valueOf() : v;
    v = isObjectLike(val) ? String(val) : val;
  }
  if (typeof v !== 'string') return v === 0 ? (v as number) : +(v as any);
  const trimmed = v.trim();
  if (/^0b[01]+$/i.test(trimmed)) return parseInt(trimmed.slice(2), 2);
  if (/^0o[0-7]+$/i.test(trimmed)) return parseInt(trimmed.slice(2), 8);
  if (/^[-+]0x[0-9a-f]+$/i.test(trimmed)) return NaN;
  return +trimmed;
}

export function toFinite(v: unknown): number {
  if (!v) return v === 0 ? (v as number) : 0;
  const num = toNumber(v);
  if (num === Infinity || num === -Infinity) return (num < 0 ? -1 : 1) * Number.MAX_VALUE;
  return num === num ? num : 0;
}

export function toInteger(v: unknown): number {
  const num = toFinite(v);
  const rem = num % 1;
  return num === num ? (rem ? num - rem : num) : 0;
}

export const toLength = (v: unknown): number => {
  if (!v) return 0;
  const len = toInteger(v);
  return len < 0 ? 0 : Math.min(len, 4294967295);
};

export const toSafeInteger = (v: unknown): number => {
  const num = toInteger(v);
  if (num > Number.MAX_SAFE_INTEGER) return Number.MAX_SAFE_INTEGER;
  if (num < Number.MIN_SAFE_INTEGER) return Number.MIN_SAFE_INTEGER;
  return num;
};

export function toPlainObject(v: unknown): Record<string, unknown> {
  if (!isObjectLike(v)) return {};
  const out: Record<string, unknown> = {};
  for (const key in v) if (isSafeKey(key)) out[key] = v[key];
  return out;
}

export function toString(v: unknown): string {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map((item) => (item == null ? '' : toString(item))).join(',');
  const res = String(v);
  return res === '0' && Object.is(v, -0) ? '-0' : res;
}

/* ---------- Unique Modern Helpers ---------- */

/** TypeScript type guard: true when value is neither null nor undefined. */
export const isDefined = <T>(v: T): v is NonNullable<T> => v !== null && v !== undefined;

/** True when value is a non-empty string (ignoring whitespace), non-empty array, or non-empty collection/object. */
export const isNonEmpty = (v: unknown): boolean => {
  if (typeof v === 'string') return v.trim().length > 0;
  return !isEmpty(v);
};

/** Parses JSON safely without throwing, returning `fallback` on invalid input. */
export function safeJsonParse<T = unknown>(str: string, fallback: T = null as T): T {
  if (typeof str !== 'string') return fallback;
  try {
    return JSON.parse(str) as T;
  } catch {
    return fallback;
  }
}
