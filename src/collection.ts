import { isArrayLike, toIteratee } from './internal/helpers.ts';
import type { Iteratee } from './internal/helpers.ts';

function entriesOf(collection: unknown): Array<[any, any]> {
  if (collection == null) return [];
  if (Array.isArray(collection) || typeof collection === 'string' || isArrayLike(collection)) {
    return Array.from(collection as ArrayLike<unknown>, (v, i) => [i, v]);
  }
  if (collection instanceof Map || collection instanceof Set) {
    return Array.from(collection.entries());
  }
  return Object.entries(collection as Record<string, unknown>);
}

export function forEach<T>(collection: T, iter?: (v: any, k: any, c: T) => unknown): T {
  const fn = toIteratee(iter as any);
  for (const [k, v] of entriesOf(collection)) {
    if (fn(v, k, collection) === false) break;
  }
  return collection;
}
export const each = forEach;

export function forEachRight<T>(collection: T, iter?: (v: any, k: any, c: T) => unknown): T {
  const fn = toIteratee(iter as any);
  const items = entriesOf(collection);
  for (let i = items.length - 1; i >= 0; i--) {
    if (fn(items[i][1], items[i][0], collection) === false) break;
  }
  return collection;
}
export const eachRight = forEachRight;

export function map<T, R = T>(
  collection: readonly T[] | Record<string, T>,
  iter: Iteratee<T, R> = (x) => x as unknown as R
): R[] {
  const fn = toIteratee(iter);
  if (Array.isArray(collection)) return collection.map((v, i) => fn(v, i, collection));
  return entriesOf(collection).map(([k, v]) => fn(v, k, collection));
}

export function filter<T>(collection: readonly T[] | Record<string, T>, pred: Iteratee<T, boolean>): T[] {
  const fn = toIteratee(pred);
  if (Array.isArray(collection)) return collection.filter((v, i) => fn(v, i, collection));
  return entriesOf(collection).filter(([k, v]) => fn(v, k, collection)).map(([, v]) => v);
}

export function reject<T>(collection: readonly T[] | Record<string, T>, pred: Iteratee<T, boolean>): T[] {
  const fn = toIteratee(pred);
  return filter(collection, (v, k, c) => !fn(v, k, c));
}

export function find<T>(
  collection: readonly T[] | Record<string, T>,
  pred: Iteratee<T, boolean>,
  fromIndex = 0
): T | undefined {
  const fn = toIteratee(pred);
  const items = entriesOf(collection);
  const start = fromIndex < 0 ? Math.max(items.length + fromIndex, 0) : fromIndex;
  for (let i = start; i < items.length; i++) {
    const [k, v] = items[i];
    if (fn(v, k, collection)) return v;
  }
  return undefined;
}

export function findLast<T>(
  collection: readonly T[] | Record<string, T>,
  pred: Iteratee<T, boolean>,
  fromIndex?: number
): T | undefined {
  const fn = toIteratee(pred);
  const items = entriesOf(collection);
  const start =
    fromIndex === undefined
      ? items.length - 1
      : fromIndex < 0
      ? Math.max(items.length + fromIndex, 0)
      : Math.min(fromIndex, items.length - 1);
  for (let i = start; i >= 0; i--) {
    const [k, v] = items[i];
    if (fn(v, k, collection)) return v;
  }
  return undefined;
}

export function every<T>(collection: readonly T[] | Record<string, T>, pred: Iteratee<T, boolean> = Boolean): boolean {
  const fn = toIteratee(pred);
  for (const [k, v] of entriesOf(collection)) if (!fn(v, k, collection)) return false;
  return true;
}

export function some<T>(collection: readonly T[] | Record<string, T>, pred: Iteratee<T, boolean> = Boolean): boolean {
  const fn = toIteratee(pred);
  for (const [k, v] of entriesOf(collection)) if (fn(v, k, collection)) return true;
  return false;
}

export function reduce<T, R = T>(
  collection: readonly T[] | Record<string, T>,
  iter: (acc: R, val: T, key: any, col: any) => R,
  accumulator?: R
): R {
  const items = entriesOf(collection);
  const fn = toIteratee(iter as any);
  let i = 0;
  let acc = accumulator as R;
  if (arguments.length < 3) {
    if (!items.length) return undefined as R;
    acc = items[0][1];
    i = 1;
  }
  for (; i < items.length; i++) acc = fn(acc, items[i][1], items[i][0], collection);
  return acc;
}

export function reduceRight<T, R = T>(
  collection: readonly T[] | Record<string, T>,
  iter: (acc: R, val: T, key: any, col: any) => R,
  accumulator?: R
): R {
  const items = entriesOf(collection);
  const fn = toIteratee(iter as any);
  let i = items.length - 1;
  let acc = accumulator as R;
  if (arguments.length < 3) {
    if (!items.length) return undefined as R;
    acc = items[i][1];
    i--;
  }
  for (; i >= 0; i--) acc = fn(acc, items[i][1], items[i][0], collection);
  return acc;
}

export function countBy<T>(
  collection: readonly T[] | Record<string, T>,
  iter: Iteratee<T> = (x) => x
): Record<string, number> {
  const fn = toIteratee(iter);
  const out: Record<string, number> = {};
  for (const [k, v] of entriesOf(collection)) {
    const key = String(fn(v, k, collection));
    if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') {
      out[key] = (out[key] || 0) + 1;
    }
  }
  return out;
}

export function groupBy<T>(
  collection: readonly T[] | Record<string, T>,
  iter: Iteratee<T> = (x) => x
): Record<string, T[]> {
  const fn = toIteratee(iter);
  const out: Record<string, T[]> = {};
  if (Array.isArray(collection)) {
    for (let i = 0; i < collection.length; i++) {
      const v = collection[i];
      const key = String(fn(v, i, collection));
      if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') {
        (out[key] || (out[key] = [])).push(v);
      }
    }
    return out;
  }
  for (const [k, v] of entriesOf(collection)) {
    const key = String(fn(v, k, collection));
    if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') {
      (out[key] || (out[key] = [])).push(v);
    }
  }
  return out;
}

export function keyBy<T>(
  collection: readonly T[] | Record<string, T>,
  iter: Iteratee<T> = (x) => x
): Record<string, T> {
  const fn = toIteratee(iter);
  const out: Record<string, T> = {};
  if (Array.isArray(collection)) {
    for (let i = 0; i < collection.length; i++) {
      const v = collection[i];
      const key = String(fn(v, i, collection));
      if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') out[key] = v;
    }
    return out;
  }
  for (const [k, v] of entriesOf(collection)) {
    const key = String(fn(v, k, collection));
    if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') out[key] = v;
  }
  return out;
}
export const indexBy = keyBy;

/** Groups into an ES6 Map preserving non-string keys (numbers, objects, symbols). */
export function groupMap<T, K = unknown>(
  collection: readonly T[] | Record<string, T>,
  iter: Iteratee<T, K> = (x) => x as unknown as K
): Map<K, T[]> {
  const fn = toIteratee(iter);
  const out = new Map<K, T[]>();
  for (const [k, v] of entriesOf(collection)) {
    const key = fn(v, k, collection);
    let bucket = out.get(key);
    if (!bucket) {
      bucket = [];
      out.set(key, bucket);
    }
    bucket.push(v);
  }
  return out;
}

export const flatMap = <T, R>(
  collection: readonly T[] | Record<string, T>,
  iter: Iteratee<T, R | readonly R[]> = (x) => x as unknown as R
): R[] => map(collection, iter).flat(1) as R[];
export const flatMapDeep = <T>(
  collection: readonly T[] | Record<string, T>,
  iter: Iteratee<T> = (x) => x
): unknown[] => map(collection, iter).flat(Infinity);
export const flatMapDepth = <T>(
  collection: readonly T[] | Record<string, T>,
  iter: Iteratee<T> = (x) => x,
  depth = 1
): unknown[] => map(collection, iter).flat(depth);

export function includes(collection: unknown, value: unknown, fromIndex = 0): boolean {
  if (collection == null) return false;
  if (typeof collection === 'string') return collection.includes(String(value), fromIndex);
  if (Array.isArray(collection)) return collection.includes(value, fromIndex);
  if (collection instanceof Set || collection instanceof Map) return collection.has(value);
  return Object.values(collection as Record<string, unknown>).slice(fromIndex).includes(value);
}

export function invokeMap(collection: readonly unknown[], path: string | ((...args: any[]) => unknown), ...args: unknown[]): unknown[] {
  return entriesOf(collection).map(([, v]) => {
    const fn = typeof path === 'function' ? path : v?.[path];
    return typeof fn === 'function' ? fn.apply(v, args) : undefined;
  });
}

export function orderBy<T>(
  collection: readonly T[] | Record<string, T>,
  iteratees: Iteratee<T> | ReadonlyArray<Iteratee<T>> = [(x) => x],
  orders: Array<'asc' | 'desc' | boolean> | 'asc' | 'desc' | boolean = []
): T[] {
  const list = entriesOf(collection).map(([, v]) => v);
  const fns = (Array.isArray(iteratees) ? iteratees : [iteratees]).map((it) => toIteratee(it as Iteratee<T>));
  const dirs = Array.isArray(orders) ? orders : [orders];
  return list.sort((a, b) => {
    for (let i = 0; i < fns.length; i++) {
      const va = fns[i](a);
      const vb = fns[i](b);
      if (va === vb) continue;
      if (va === undefined) return 1;
      if (vb === undefined) return -1;
      const cmp = va > vb ? 1 : -1;
      return dirs[i] === 'desc' || dirs[i] === false ? -cmp : cmp;
    }
    return 0;
  });
}

export function sortBy<T>(
  collection: readonly T[] | Record<string, T>,
  ...iteratees: Array<Iteratee<T> | ReadonlyArray<Iteratee<T>>>
): T[] {
  const list = iteratees.flat() as Iteratee<T>[];
  return orderBy(collection, list.length ? list : [(x) => x], []);
}

export function partition<T>(collection: readonly T[] | Record<string, T>, pred: Iteratee<T, boolean>): [T[], T[]] {
  const fn = toIteratee(pred);
  const pass: T[] = [];
  const fail: T[] = [];
  if (Array.isArray(collection)) {
    for (let i = 0; i < collection.length; i++) {
      const v = collection[i];
      (fn(v, i, collection) ? pass : fail).push(v);
    }
    return [pass, fail];
  }
  for (const [k, v] of entriesOf(collection)) {
    (fn(v, k, collection) ? pass : fail).push(v);
  }
  return [pass, fail];
}

export function sample<T>(collection: readonly T[] | Record<string, T>): T | undefined {
  const list = entriesOf(collection).map(([, v]) => v);
  return list.length ? list[Math.floor(Math.random() * list.length)] : undefined;
}

export function shuffle<T>(collection: readonly T[] | Record<string, T>): T[] {
  const out = entriesOf(collection).map(([, v]) => v);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function sampleSize<T>(collection: readonly T[] | Record<string, T>, n = 1): T[] {
  return shuffle(collection).slice(0, Math.max(0, Math.trunc(n)));
}

export function size(collection: unknown): number {
  if (collection == null) return 0;
  if (typeof collection === 'string' || Array.isArray(collection) || isArrayLike(collection)) {
    return (collection as { length: number }).length;
  }
  if (collection instanceof Map || collection instanceof Set) return collection.size;
  return Object.keys(collection as object).length;
}

/** Aggregates flat record arrays into a cross-tabulated matrix grouped by `rowKey` and `colKey`. */
export function pivot<T, R = T[]>(
  rows: readonly T[],
  rowKey: Iteratee<T>,
  colKey: Iteratee<T>,
  reducer: (group: T[]) => R = ((g: T[]) => g) as any
): Record<string, Record<string, R>> {
  const getRow = toIteratee(rowKey);
  const getCol = toIteratee(colKey);
  const buckets: Record<string, Record<string, T[]>> = {};

  for (const item of rows || []) {
    const rk = String(getRow(item));
    const ck = String(getCol(item));
    if (rk === '__proto__' || rk === 'constructor' || rk === 'prototype') continue;
    if (ck === '__proto__' || ck === 'constructor' || ck === 'prototype') continue;
    const rowBucket = buckets[rk] || (buckets[rk] = {});
    (rowBucket[ck] || (rowBucket[ck] = [])).push(item);
  }

  const out: Record<string, Record<string, R>> = {};
  for (const [rk, cols] of Object.entries(buckets)) {
    out[rk] = {};
    for (const [ck, items] of Object.entries(cols)) {
      out[rk][ck] = reducer(items);
    }
  }
  return out;
}
