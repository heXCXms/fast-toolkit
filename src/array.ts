import { baseIsEqual, toIteratee } from './internal/helpers.ts';
import type { Iteratee } from './internal/helpers.ts';

export type Comparator<T> = (a: T, b: T) => boolean;

export interface PaginationResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export function chunk<T>(arr: readonly T[], size = 1): T[][] {
  const len = Array.isArray(arr) ? arr.length : 0;
  const step = Math.trunc(size);
  if (!len || step < 1) return [];
  const out = new Array<T[]>(Math.ceil(len / step));
  for (let i = 0, idx = 0; i < len; i += step) out[idx++] = arr.slice(i, i + step);
  return out;
}

export function compact<T>(arr: readonly (T | null | undefined | false | 0 | '')[]): T[] {
  if (!Array.isArray(arr)) return [];
  const out: T[] = [];
  for (let i = 0; i < arr.length; i++) if (arr[i]) out.push(arr[i] as T);
  return out;
}

export const concat = <T>(arr: readonly T[], ...values: Array<T | readonly T[]>): T[] =>
  (Array.isArray(arr) ? arr : arr == null ? [] : [arr]).concat(...(values as any[]));

export function difference<T>(arr: readonly T[], ...values: Array<readonly T[]>): T[] {
  if (!Array.isArray(arr) || !arr.length) return [];
  const exclude = new Set<T>();
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (Array.isArray(v)) for (let j = 0; j < v.length; j++) exclude.add(v[j]);
  }
  const out: T[] = [];
  for (let i = 0; i < arr.length; i++) if (!exclude.has(arr[i])) out.push(arr[i]);
  return out;
}

export function differenceBy<T>(arr: readonly T[], values: readonly T[], iter: Iteratee<T> = (x) => x): T[] {
  if (!Array.isArray(arr)) return [];
  const fn = toIteratee(iter);
  const exclude = new Set((Array.isArray(values) ? values : []).map(fn));
  return arr.filter((item) => !exclude.has(fn(item)));
}

export function differenceWith<T>(arr: readonly T[], values: readonly T[], comparator: Comparator<T> = baseIsEqual): T[] {
  if (!Array.isArray(arr)) return [];
  const list = Array.isArray(values) ? values : [];
  return arr.filter((a) => !list.some((b) => comparator(a, b)));
}

export const drop = <T>(arr: readonly T[], n = 1): T[] => (Array.isArray(arr) ? arr.slice(Math.max(Math.trunc(n), 0)) : []);

export function dropRight<T>(arr: readonly T[], n = 1): T[] {
  if (!Array.isArray(arr)) return [];
  const count = Math.max(Math.trunc(n), 0);
  return count >= arr.length ? [] : arr.slice(0, arr.length - count);
}

export function dropWhile<T>(arr: readonly T[], pred: Iteratee<T, boolean>): T[] {
  if (!Array.isArray(arr)) return [];
  const fn = toIteratee(pred);
  let i = 0;
  while (i < arr.length && fn(arr[i], i, arr)) i++;
  return arr.slice(i);
}

export function dropRightWhile<T>(arr: readonly T[], pred: Iteratee<T, boolean>): T[] {
  if (!Array.isArray(arr)) return [];
  const fn = toIteratee(pred);
  let i = arr.length - 1;
  while (i >= 0 && fn(arr[i], i, arr)) i--;
  return arr.slice(0, i + 1);
}

export const fill = <T>(arr: T[], value: T, start = 0, end?: number): T[] =>
  Array.isArray(arr) ? arr.fill(value, start, end) : [];

export function findIndex<T>(arr: readonly T[], pred: Iteratee<T, boolean>, fromIndex = 0): number {
  if (!Array.isArray(arr)) return -1;
  const fn = toIteratee(pred);
  const start = fromIndex < 0 ? Math.max(arr.length + fromIndex, 0) : fromIndex;
  for (let i = start; i < arr.length; i++) if (fn(arr[i], i, arr)) return i;
  return -1;
}

export function findLastIndex<T>(arr: readonly T[], pred: Iteratee<T, boolean>, fromIndex?: number): number {
  if (!Array.isArray(arr)) return -1;
  const fn = toIteratee(pred);
  const start =
    fromIndex === undefined
      ? arr.length - 1
      : fromIndex < 0
      ? Math.max(arr.length + fromIndex, 0)
      : Math.min(fromIndex, arr.length - 1);
  for (let i = start; i >= 0; i--) if (fn(arr[i], i, arr)) return i;
  return -1;
}

export const head = <T>(arr: readonly T[]): T | undefined => (Array.isArray(arr) && arr.length ? arr[0] : undefined);
export const first = head;

export const flatten = <T>(arr: ReadonlyArray<T | readonly T[]>): T[] => (Array.isArray(arr) ? (arr.flat(1) as T[]) : []);
export const flattenDeep = (arr: readonly unknown[]): unknown[] => (Array.isArray(arr) ? arr.flat(Infinity) : []);
export const flattenDepth = (arr: readonly unknown[], depth = 1): unknown[] =>
  Array.isArray(arr) ? arr.flat(depth) : [];

export function fromPairs<V = unknown>(pairs: ReadonlyArray<readonly [PropertyKey, V]>): Record<string, V> {
  const out: Record<string, V> = {};
  if (!Array.isArray(pairs)) return out;
  for (const pair of pairs) {
    if (Array.isArray(pair) && pair.length >= 1) {
      const key = String(pair[0]);
      if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') out[key] = pair[1];
    }
  }
  return out;
}

export const indexOf = <T>(arr: readonly T[], value: T, fromIndex = 0): number =>
  Array.isArray(arr) ? arr.indexOf(value, fromIndex) : -1;
export const initial = <T>(arr: readonly T[]): T[] => (Array.isArray(arr) && arr.length > 1 ? arr.slice(0, -1) : []);

export function intersection<T>(...arrays: Array<readonly T[]>): T[] {
  if (!arrays.length || !Array.isArray(arrays[0])) return [];
  const sets = arrays.slice(1).map((a) => new Set(Array.isArray(a) ? a : []));
  return uniq(arrays[0]).filter((item) => sets.every((s) => s.has(item)));
}

export function intersectionBy<T>(arr: readonly T[], values: readonly T[], iter: Iteratee<T> = (x) => x): T[] {
  if (!Array.isArray(arr) || !Array.isArray(values)) return [];
  const fn = toIteratee(iter);
  const set = new Set(values.map(fn));
  return uniqBy(arr, fn).filter((item) => set.has(fn(item)));
}

export function intersectionWith<T>(
  arr: readonly T[],
  values: readonly T[],
  comparator: Comparator<T> = baseIsEqual
): T[] {
  if (!Array.isArray(arr) || !Array.isArray(values)) return [];
  return uniqWith(arr, comparator).filter((a) => values.some((b) => comparator(a, b)));
}

export const join = (arr: readonly unknown[], sep = ','): string => (Array.isArray(arr) ? arr.join(sep) : '');
export const last = <T>(arr: readonly T[]): T | undefined =>
  Array.isArray(arr) && arr.length ? arr[arr.length - 1] : undefined;
export const lastIndexOf = <T>(arr: readonly T[], value: T, fromIndex?: number): number =>
  Array.isArray(arr) ? (fromIndex === undefined ? arr.lastIndexOf(value) : arr.lastIndexOf(value, fromIndex)) : -1;
export const nth = <T>(arr: readonly T[], n = 0): T | undefined => (Array.isArray(arr) ? arr.at(Math.trunc(n)) : undefined);

export function pull<T>(arr: T[], ...values: T[]): T[] {
  if (!Array.isArray(arr)) return arr;
  const set = new Set(values);
  let write = 0;
  for (let i = 0; i < arr.length; i++) if (!set.has(arr[i])) arr[write++] = arr[i];
  arr.length = write;
  return arr;
}

export const pullAll = <T>(arr: T[], values: readonly T[] = []): T[] =>
  pull(arr, ...(Array.isArray(values) ? values : []));

export function pullAt<T>(arr: T[], ...indexes: Array<number | readonly number[]>): T[] {
  if (!Array.isArray(arr)) return [];
  const flat = indexes.flat().map(Number);
  const pulled = flat.map((idx) => arr[idx]);
  const removeSet = new Set(flat);
  let write = 0;
  for (let i = 0; i < arr.length; i++) if (!removeSet.has(i)) arr[write++] = arr[i];
  arr.length = write;
  return pulled;
}

export function remove<T>(arr: T[], pred: Iteratee<T, boolean>): T[] {
  const removed: T[] = [];
  if (!Array.isArray(arr)) return removed;
  const fn = toIteratee(pred);
  let write = 0;
  for (let i = 0; i < arr.length; i++) {
    if (fn(arr[i], i, arr)) removed.push(arr[i]);
    else arr[write++] = arr[i];
  }
  arr.length = write;
  return removed;
}

export const reverse = <T>(arr: T[]): T[] => (Array.isArray(arr) ? arr.reverse() : arr);
export const slice = <T>(arr: readonly T[], start = 0, end?: number): T[] =>
  Array.isArray(arr) ? arr.slice(start, end) : [];

export function sortedIndex<T>(arr: readonly T[], value: T): number {
  if (!Array.isArray(arr)) return 0;
  let low = 0;
  let high = arr.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (arr[mid] < value) low = mid + 1;
    else high = mid;
  }
  return low;
}

export function sortedUniq<T>(arr: readonly T[]): T[] {
  if (!Array.isArray(arr) || !arr.length) return [];
  const out = [arr[0]];
  for (let i = 1; i < arr.length; i++) if (!Object.is(arr[i], arr[i - 1])) out.push(arr[i]);
  return out;
}

export const tail = <T>(arr: readonly T[]): T[] => (Array.isArray(arr) && arr.length > 1 ? arr.slice(1) : []);
export const take = <T>(arr: readonly T[], n = 1): T[] =>
  Array.isArray(arr) ? arr.slice(0, Math.max(Math.trunc(n), 0)) : [];

export function takeRight<T>(arr: readonly T[], n = 1): T[] {
  if (!Array.isArray(arr)) return [];
  const count = Math.max(Math.trunc(n), 0);
  return count === 0 ? [] : arr.slice(-count);
}

export function takeWhile<T>(arr: readonly T[], pred: Iteratee<T, boolean>): T[] {
  if (!Array.isArray(arr)) return [];
  const fn = toIteratee(pred);
  let i = 0;
  while (i < arr.length && fn(arr[i], i, arr)) i++;
  return arr.slice(0, i);
}

export function takeRightWhile<T>(arr: readonly T[], pred: Iteratee<T, boolean>): T[] {
  if (!Array.isArray(arr)) return [];
  const fn = toIteratee(pred);
  let i = arr.length - 1;
  while (i >= 0 && fn(arr[i], i, arr)) i--;
  return arr.slice(i + 1);
}

export const uniq = <T>(arr: readonly T[]): T[] => (Array.isArray(arr) ? Array.from(new Set(arr)) : []);

export function uniqBy<T>(arr: readonly T[], iter: Iteratee<T> = (x) => x): T[] {
  if (!Array.isArray(arr)) return [];
  const fn = toIteratee(iter);
  const seen = new Set<unknown>();
  const out: T[] = [];
  for (let i = 0; i < arr.length; i++) {
    const k = fn(arr[i], i, arr);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(arr[i]);
    }
  }
  return out;
}

export function uniqWith<T>(arr: readonly T[], comparator: Comparator<T> = baseIsEqual): T[] {
  if (!Array.isArray(arr)) return [];
  const out: T[] = [];
  for (const item of arr) {
    if (!out.some((existing) => comparator(item, existing))) out.push(item);
  }
  return out;
}

export const union = <T>(...arrays: Array<readonly T[]>): T[] => uniq(arrays.flat());

export function unionBy<T = unknown>(...args: unknown[]): T[] {
  const lastArg = args[args.length - 1];
  const iter = typeof lastArg === 'function' || typeof lastArg === 'string' ? (args.pop() as Iteratee<T>) : (x: T) => x;
  return uniqBy((args as T[][]).flat(), iter);
}

export function without<T>(arr: readonly T[], ...values: T[]): T[] {
  if (!Array.isArray(arr)) return [];
  const exclude = new Set(values);
  return arr.filter((v) => !exclude.has(v));
}

export function xor<T>(...arrays: Array<readonly T[]>): T[] {
  const counts = new Map<T, number>();
  for (const arr of arrays) {
    if (!Array.isArray(arr)) continue;
    for (const item of uniq(arr)) counts.set(item, (counts.get(item) || 0) + 1);
  }
  const out: T[] = [];
  for (const [k, c] of counts) if (c === 1) out.push(k);
  return out;
}

export function xorBy<T = unknown>(...args: unknown[]): T[] {
  const iter = args.pop() as Iteratee<T>;
  const fn = toIteratee(iter);
  const counts = new Map<unknown, number>();
  const values = new Map<unknown, T>();
  for (const arr of args) {
    if (!Array.isArray(arr)) continue;
    for (const item of uniqBy(arr as T[], fn)) {
      const k = fn(item);
      counts.set(k, (counts.get(k) || 0) + 1);
      if (!values.has(k)) values.set(k, item);
    }
  }
  const out: T[] = [];
  for (const [k, c] of counts) if (c === 1) out.push(values.get(k) as T);
  return out;
}

export function zip(...arrays: Array<readonly unknown[]>): unknown[][] {
  const cols = arrays.length;
  if (!cols) return [];
  let maxLen = 0;
  for (let c = 0; c < cols; c++) {
    if (Array.isArray(arrays[c]) && arrays[c].length > maxLen) maxLen = arrays[c].length;
  }
  const out = new Array<unknown[]>(maxLen);
  for (let i = 0; i < maxLen; i++) {
    const row = new Array(cols);
    for (let c = 0; c < cols; c++) row[c] = Array.isArray(arrays[c]) ? arrays[c][i] : undefined;
    out[i] = row;
  }
  return out;
}

export const unzip = (arr: readonly unknown[][]): unknown[][] => (Array.isArray(arr) && arr.length ? zip(...arr) : []);

export function zipObject<V = unknown>(props: readonly PropertyKey[] = [], values: readonly V[] = []): Record<string, V> {
  const out: Record<string, V> = {};
  for (let i = 0; i < props.length; i++) {
    const k = String(props[i]);
    if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') out[k] = values[i];
  }
  return out;
}

/* ---------- Unique Modern Immutable Array Helpers ---------- */

/** Immutably adds `item` if not present, or removes it if present (great for selection/tag UI state). */
export function toggle<T>(arr: readonly T[], item: T, by?: Iteratee<T>): T[] {
  const list = Array.isArray(arr) ? arr : [];
  const fn = by ? toIteratee(by) : null;
  const target = fn ? fn(item) : item;
  const idx = list.findIndex((x) => (fn ? Object.is(fn(x), target) : Object.is(x, target)));
  return idx === -1 ? [...list, item] : [...list.slice(0, idx), ...list.slice(idx + 1)];
}

/** Immutably moves an item from `fromIndex` to `toIndex` (ideal for drag-and-drop & reordering). */
export function move<T>(arr: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (!Array.isArray(arr) || !arr.length) return [];
  const out = arr.slice();
  const from = fromIndex < 0 ? Math.max(out.length + fromIndex, 0) : Math.min(fromIndex, out.length - 1);
  const to = toIndex < 0 ? Math.max(out.length + toIndex, 0) : Math.min(toIndex, out.length - 1);
  const [item] = out.splice(from, 1);
  out.splice(to, 0, item);
  return out;
}

/** Immutably inserts items at `index`. */
export function insertAt<T>(arr: readonly T[], index: number, ...items: T[]): T[] {
  const list = Array.isArray(arr) ? arr : [];
  const i = index < 0 ? Math.max(list.length + index, 0) : Math.min(index, list.length);
  return [...list.slice(0, i), ...items, ...list.slice(i)];
}

/** Immutably removes the item at `index`. */
export function removeAt<T>(arr: readonly T[], index: number): T[] {
  if (!Array.isArray(arr) || !arr.length) return [];
  const i = index < 0 ? arr.length + index : index;
  if (i < 0 || i >= arr.length) return arr.slice();
  return [...arr.slice(0, i), ...arr.slice(i + 1)];
}

/** Paginates an array and returns items plus metadata. */
export function paginate<T>(arr: readonly T[], page = 1, pageSize = 10): PaginationResult<T> {
  const list = Array.isArray(arr) ? arr : [];
  const size = Math.max(1, Math.trunc(pageSize));
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, Math.trunc(page)), totalPages);
  const start = (current - 1) * size;
  return {
    items: list.slice(start, start + size),
    page: current,
    pageSize: size,
    total,
    totalPages,
    hasNext: current < totalPages,
    hasPrev: current > 1,
  };
}

/** Generates overlapping sliding-window slices of `size` across `arr`. */
export function windowed<T>(arr: readonly T[], size = 2, step = 1): T[][] {
  if (!Array.isArray(arr) || size < 1 || step < 1 || arr.length < size) return [];
  const w = Math.trunc(size);
  const s = Math.trunc(step);
  const out: T[][] = [];
  for (let i = 0; i <= arr.length - w; i += s) {
    out.push(arr.slice(i, i + w));
  }
  return out;
}

/** Performs O(log n) binary search on a sorted array, returning the matching index or `-1`. */
export function binarySearch<T>(
  sortedArr: readonly T[],
  target: T,
  compare: (a: T, b: T) => number = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
): number {
  if (!Array.isArray(sortedArr) || !sortedArr.length) return -1;
  let low = 0;
  let high = sortedArr.length - 1;
  while (low <= high) {
    const mid = (low + high) >>> 1;
    const cmp = compare(sortedArr[mid], target);
    if (cmp === 0) return mid;
    if (cmp < 0) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}

/** Computes a deduplicated `Set` union across two or more iterables, using native ES2025 `Set.prototype.union` when available. */
export function setUnion<T>(...iterables: ReadonlyArray<Iterable<T>>): Set<T> {
  const result = new Set<T>();
  for (let i = 0; i < iterables.length; i++) {
    const itemSet = iterables[i];
    if (!itemSet) continue;
    const nativeUnion = (result as unknown as { union?: (other: Set<T>) => Set<T> }).union;
    if (itemSet instanceof Set && typeof nativeUnion === 'function') {
      const merged = nativeUnion.call(result, itemSet);
      result.clear();
      for (const v of merged) result.add(v);
    } else {
      for (const v of itemSet) result.add(v);
    }
  }
  return result;
}
