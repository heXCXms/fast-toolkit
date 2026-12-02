import { baseIsEqual, toIteratee } from './internal/helpers.js';

export function chunk(arr, size = 1) {
  const len = Array.isArray(arr) ? arr.length : 0;
  const step = Math.trunc(size);
  if (!len || step < 1) return [];
  const out = new Array(Math.ceil(len / step));
  for (let i = 0, idx = 0; i < len; i += step) out[idx++] = arr.slice(i, i + step);
  return out;
}

export function compact(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (let i = 0; i < arr.length; i++) if (arr[i]) out.push(arr[i]);
  return out;
}

export const concat = (arr, ...values) => (Array.isArray(arr) ? arr : arr == null ? [] : [arr]).concat(...values);

export function difference(arr, ...values) {
  if (!Array.isArray(arr) || !arr.length) return [];
  const exclude = new Set();
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (Array.isArray(v)) for (let j = 0; j < v.length; j++) exclude.add(v[j]);
  }
  const out = [];
  for (let i = 0; i < arr.length; i++) if (!exclude.has(arr[i])) out.push(arr[i]);
  return out;
}

export function differenceBy(arr, values, iter = (x) => x) {
  if (!Array.isArray(arr)) return [];
  const fn = toIteratee(iter);
  const exclude = new Set((Array.isArray(values) ? values : []).map(fn));
  return arr.filter((item) => !exclude.has(fn(item)));
}

export function differenceWith(arr, values, comparator = baseIsEqual) {
  if (!Array.isArray(arr)) return [];
  const list = Array.isArray(values) ? values : [];
  return arr.filter((a) => !list.some((b) => comparator(a, b)));
}

export const drop = (arr, n = 1) => (Array.isArray(arr) ? arr.slice(Math.max(Math.trunc(n), 0)) : []);

export function dropRight(arr, n = 1) {
  if (!Array.isArray(arr)) return [];
  const count = Math.max(Math.trunc(n), 0);
  return count >= arr.length ? [] : arr.slice(0, arr.length - count);
}

export function dropWhile(arr, pred) {
  if (!Array.isArray(arr)) return [];
  const fn = toIteratee(pred);
  let i = 0;
  while (i < arr.length && fn(arr[i], i, arr)) i++;
  return arr.slice(i);
}

export function dropRightWhile(arr, pred) {
  if (!Array.isArray(arr)) return [];
  const fn = toIteratee(pred);
  let i = arr.length - 1;
  while (i >= 0 && fn(arr[i], i, arr)) i--;
  return arr.slice(0, i + 1);
}

export const fill = (arr, value, start = 0, end) => (Array.isArray(arr) ? arr.fill(value, start, end) : []);

export function findIndex(arr, pred, fromIndex = 0) {
  if (!Array.isArray(arr)) return -1;
  const fn = toIteratee(pred);
  const start = fromIndex < 0 ? Math.max(arr.length + fromIndex, 0) : fromIndex;
  for (let i = start; i < arr.length; i++) if (fn(arr[i], i, arr)) return i;
  return -1;
}

export function findLastIndex(arr, pred, fromIndex) {
  if (!Array.isArray(arr)) return -1;
  const fn = toIteratee(pred);
  const start = fromIndex === undefined ? arr.length - 1 : fromIndex < 0 ? Math.max(arr.length + fromIndex, 0) : Math.min(fromIndex, arr.length - 1);
  for (let i = start; i >= 0; i--) if (fn(arr[i], i, arr)) return i;
  return -1;
}

export const head = (arr) => (Array.isArray(arr) && arr.length ? arr[0] : undefined);
export const first = head;

export const flatten = (arr) => (Array.isArray(arr) ? arr.flat(1) : []);
export const flattenDeep = (arr) => (Array.isArray(arr) ? arr.flat(Infinity) : []);
export const flattenDepth = (arr, depth = 1) => (Array.isArray(arr) ? arr.flat(depth) : []);

export function fromPairs(pairs) {
  const out = {};
  if (!Array.isArray(pairs)) return out;
  for (const pair of pairs) {
    if (Array.isArray(pair) && pair.length >= 1) {
      const key = String(pair[0]);
      if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') out[key] = pair[1];
    }
  }
  return out;
}

export const indexOf = (arr, value, fromIndex = 0) => (Array.isArray(arr) ? arr.indexOf(value, fromIndex) : -1);
export const initial = (arr) => (Array.isArray(arr) && arr.length > 1 ? arr.slice(0, -1) : []);

export function intersection(...arrays) {
  if (!arrays.length || !Array.isArray(arrays[0])) return [];
  const sets = arrays.slice(1).map((a) => new Set(Array.isArray(a) ? a : []));
  return uniq(arrays[0]).filter((item) => sets.every((s) => s.has(item)));
}

export function intersectionBy(arr, values, iter = (x) => x) {
  if (!Array.isArray(arr) || !Array.isArray(values)) return [];
  const fn = toIteratee(iter);
  const set = new Set(values.map(fn));
  return uniqBy(arr, fn).filter((item) => set.has(fn(item)));
}

export function intersectionWith(arr, values, comparator = baseIsEqual) {
  if (!Array.isArray(arr) || !Array.isArray(values)) return [];
  return uniqWith(arr, comparator).filter((a) => values.some((b) => comparator(a, b)));
}

export const join = (arr, sep = ',') => (Array.isArray(arr) ? arr.join(sep) : '');
export const last = (arr) => (Array.isArray(arr) && arr.length ? arr[arr.length - 1] : undefined);
export const lastIndexOf = (arr, value, fromIndex) => (Array.isArray(arr) ? (fromIndex === undefined ? arr.lastIndexOf(value) : arr.lastIndexOf(value, fromIndex)) : -1);
export const nth = (arr, n = 0) => (Array.isArray(arr) ? arr.at(Math.trunc(n)) : undefined);

export function pull(arr, ...values) {
  if (!Array.isArray(arr)) return arr;
  const set = new Set(values);
  let write = 0;
  for (let i = 0; i < arr.length; i++) if (!set.has(arr[i])) arr[write++] = arr[i];
  arr.length = write;
  return arr;
}

export const pullAll = (arr, values = []) => pull(arr, ...(Array.isArray(values) ? values : []));

export function pullAt(arr, ...indexes) {
  if (!Array.isArray(arr)) return [];
  const flat = indexes.flat().map(Number);
  const pulled = flat.map((idx) => arr[idx]);
  const removeSet = new Set(flat);
  let write = 0;
  for (let i = 0; i < arr.length; i++) if (!removeSet.has(i)) arr[write++] = arr[i];
  arr.length = write;
  return pulled;
}

export function remove(arr, pred) {
  const removed = [];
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

export const reverse = (arr) => (Array.isArray(arr) ? arr.reverse() : arr);
export const slice = (arr, start = 0, end) => (Array.isArray(arr) ? arr.slice(start, end) : []);

export function sortedIndex(arr, value) {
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

export function sortedUniq(arr) {
  if (!Array.isArray(arr) || !arr.length) return [];
  const out = [arr[0]];
  for (let i = 1; i < arr.length; i++) if (!Object.is(arr[i], arr[i - 1])) out.push(arr[i]);
  return out;
}

export const tail = (arr) => (Array.isArray(arr) && arr.length > 1 ? arr.slice(1) : []);
export const take = (arr, n = 1) => (Array.isArray(arr) ? arr.slice(0, Math.max(Math.trunc(n), 0)) : []);

export function takeRight(arr, n = 1) {
  if (!Array.isArray(arr)) return [];
  const count = Math.max(Math.trunc(n), 0);
  return count === 0 ? [] : arr.slice(-count);
}

export function takeWhile(arr, pred) {
  if (!Array.isArray(arr)) return [];
  const fn = toIteratee(pred);
  let i = 0;
  while (i < arr.length && fn(arr[i], i, arr)) i++;
  return arr.slice(0, i);
}

export function takeRightWhile(arr, pred) {
  if (!Array.isArray(arr)) return [];
  const fn = toIteratee(pred);
  let i = arr.length - 1;
  while (i >= 0 && fn(arr[i], i, arr)) i--;
  return arr.slice(i + 1);
}

export const uniq = (arr) => (Array.isArray(arr) ? Array.from(new Set(arr)) : []);

export function uniqBy(arr, iter = (x) => x) {
  if (!Array.isArray(arr)) return [];
  const fn = toIteratee(iter);
  const seen = new Set();
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const k = fn(arr[i], i, arr);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(arr[i]);
    }
  }
  return out;
}

export function uniqWith(arr, comparator = baseIsEqual) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const item of arr) {
    if (!out.some((existing) => comparator(item, existing))) out.push(item);
  }
  return out;
}

export const union = (...arrays) => uniq(arrays.flat());

export function unionBy(...args) {
  const iter = typeof args[args.length - 1] === 'function' || typeof args[args.length - 1] === 'string' ? args.pop() : (x) => x;
  return uniqBy(args.flat(), iter);
}

export function without(arr, ...values) {
  if (!Array.isArray(arr)) return [];
  const exclude = new Set(values);
  return arr.filter((v) => !exclude.has(v));
}

export function xor(...arrays) {
  const counts = new Map();
  for (const arr of arrays) {
    if (!Array.isArray(arr)) continue;
    for (const item of uniq(arr)) counts.set(item, (counts.get(item) || 0) + 1);
  }
  const out = [];
  for (const [k, c] of counts) if (c === 1) out.push(k);
  return out;
}

export function xorBy(...args) {
  const iter = args.pop();
  const fn = toIteratee(iter);
  const counts = new Map();
  const values = new Map();
  for (const arr of args) {
    if (!Array.isArray(arr)) continue;
    for (const item of uniqBy(arr, fn)) {
      const k = fn(item);
      counts.set(k, (counts.get(k) || 0) + 1);
      if (!values.has(k)) values.set(k, item);
    }
  }
  const out = [];
  for (const [k, c] of counts) if (c === 1) out.push(values.get(k));
  return out;
}

export function zip(...arrays) {
  const cols = arrays.length;
  if (!cols) return [];
  let maxLen = 0;
  for (let c = 0; c < cols; c++) {
    if (Array.isArray(arrays[c]) && arrays[c].length > maxLen) maxLen = arrays[c].length;
  }
  const out = new Array(maxLen);
  for (let i = 0; i < maxLen; i++) {
    const row = new Array(cols);
    for (let c = 0; c < cols; c++) row[c] = Array.isArray(arrays[c]) ? arrays[c][i] : undefined;
    out[i] = row;
  }
  return out;
}

export const unzip = (arr) => (Array.isArray(arr) && arr.length ? zip(...arr) : []);

export function zipObject(props = [], values = []) {
  const out = {};
  for (let i = 0; i < props.length; i++) {
    const k = String(props[i]);
    if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') out[k] = values[i];
  }
  return out;
}

/* ---------- Unique Modern Immutable Array Helpers ---------- */

/** Immutably adds `item` if not present, or removes it if present (great for selection/tag UI state). */
export function toggle(arr, item, by) {
  const list = Array.isArray(arr) ? arr : [];
  const fn = by ? toIteratee(by) : null;
  const target = fn ? fn(item) : item;
  const idx = list.findIndex((x) => (fn ? Object.is(fn(x), target) : Object.is(x, target)));
  return idx === -1 ? [...list, item] : [...list.slice(0, idx), ...list.slice(idx + 1)];
}

/** Immutably moves an item from `fromIndex` to `toIndex` (ideal for drag-and-drop & reordering). */
export function move(arr, fromIndex, toIndex) {
  if (!Array.isArray(arr) || !arr.length) return [];
  const out = arr.slice();
  const from = fromIndex < 0 ? Math.max(out.length + fromIndex, 0) : Math.min(fromIndex, out.length - 1);
  const to = toIndex < 0 ? Math.max(out.length + toIndex, 0) : Math.min(toIndex, out.length - 1);
  const [item] = out.splice(from, 1);
  out.splice(to, 0, item);
  return out;
}

/** Immutably inserts items at `index`. */
export function insertAt(arr, index, ...items) {
  const list = Array.isArray(arr) ? arr : [];
  const i = index < 0 ? Math.max(list.length + index, 0) : Math.min(index, list.length);
  return [...list.slice(0, i), ...items, ...list.slice(i)];
}

/** Immutably removes the item at `index`. */
export function removeAt(arr, index) {
  if (!Array.isArray(arr) || !arr.length) return [];
  const i = index < 0 ? arr.length + index : index;
  if (i < 0 || i >= arr.length) return arr.slice();
  return [...arr.slice(0, i), ...arr.slice(i + 1)];
}

/** Paginates an array and returns items plus metadata. */
export function paginate(arr, page = 1, pageSize = 10) {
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
