import { isArrayLike, toIteratee } from './internal/helpers.js';

function entriesOf(collection) {
  if (collection == null) return [];
  if (Array.isArray(collection) || typeof collection === 'string' || isArrayLike(collection)) {
    return Array.from(collection, (v, i) => [i, v]);
  }
  if (collection instanceof Map || collection instanceof Set) {
    return Array.from(collection.entries());
  }
  return Object.entries(collection);
}

export function forEach(collection, iter) {
  const fn = toIteratee(iter);
  for (const [k, v] of entriesOf(collection)) {
    if (fn(v, k, collection) === false) break;
  }
  return collection;
}
export const each = forEach;

export function forEachRight(collection, iter) {
  const fn = toIteratee(iter);
  const items = entriesOf(collection);
  for (let i = items.length - 1; i >= 0; i--) {
    if (fn(items[i][1], items[i][0], collection) === false) break;
  }
  return collection;
}
export const eachRight = forEachRight;

export function map(collection, iter = (x) => x) {
  const fn = toIteratee(iter);
  if (Array.isArray(collection)) return collection.map((v, i) => fn(v, i, collection));
  return entriesOf(collection).map(([k, v]) => fn(v, k, collection));
}

export function filter(collection, pred) {
  const fn = toIteratee(pred);
  if (Array.isArray(collection)) return collection.filter((v, i) => fn(v, i, collection));
  return entriesOf(collection).filter(([k, v]) => fn(v, k, collection)).map(([, v]) => v);
}

export function reject(collection, pred) {
  const fn = toIteratee(pred);
  return filter(collection, (v, k, c) => !fn(v, k, c));
}

export function find(collection, pred, fromIndex = 0) {
  const fn = toIteratee(pred);
  const items = entriesOf(collection);
  const start = fromIndex < 0 ? Math.max(items.length + fromIndex, 0) : fromIndex;
  for (let i = start; i < items.length; i++) {
    const [k, v] = items[i];
    if (fn(v, k, collection)) return v;
  }
  return undefined;
}

export function findLast(collection, pred, fromIndex) {
  const fn = toIteratee(pred);
  const items = entriesOf(collection);
  const start = fromIndex === undefined ? items.length - 1 : fromIndex < 0 ? Math.max(items.length + fromIndex, 0) : Math.min(fromIndex, items.length - 1);
  for (let i = start; i >= 0; i--) {
    const [k, v] = items[i];
    if (fn(v, k, collection)) return v;
  }
  return undefined;
}

export function every(collection, pred = Boolean) {
  const fn = toIteratee(pred);
  for (const [k, v] of entriesOf(collection)) if (!fn(v, k, collection)) return false;
  return true;
}

export function some(collection, pred = Boolean) {
  const fn = toIteratee(pred);
  for (const [k, v] of entriesOf(collection)) if (fn(v, k, collection)) return true;
  return false;
}

export function reduce(collection, iter, accumulator) {
  const items = entriesOf(collection);
  const fn = toIteratee(iter);
  let i = 0;
  let acc = accumulator;
  if (arguments.length < 3) {
    if (!items.length) return undefined;
    acc = items[0][1];
    i = 1;
  }
  for (; i < items.length; i++) acc = fn(acc, items[i][1], items[i][0], collection);
  return acc;
}

export function reduceRight(collection, iter, accumulator) {
  const items = entriesOf(collection);
  const fn = toIteratee(iter);
  let i = items.length - 1;
  let acc = accumulator;
  if (arguments.length < 3) {
    if (!items.length) return undefined;
    acc = items[i][1];
    i--;
  }
  for (; i >= 0; i--) acc = fn(acc, items[i][1], items[i][0], collection);
  return acc;
}

export function countBy(collection, iter = (x) => x) {
  const fn = toIteratee(iter);
  const out = {};
  for (const [k, v] of entriesOf(collection)) {
    const key = String(fn(v, k, collection));
    if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') {
      out[key] = (out[key] || 0) + 1;
    }
  }
  return out;
}

export function groupBy(collection, iter = (x) => x) {
  const fn = toIteratee(iter);
  const out = {};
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

export function keyBy(collection, iter = (x) => x) {
  const fn = toIteratee(iter);
  const out = {};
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

/** Unique modern helper: groups into an ES6 Map preserving non-string keys (numbers, objects, symbols). */
export function groupMap(collection, iter = (x) => x) {
  const fn = toIteratee(iter);
  const out = new Map();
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

export const flatMap = (collection, iter = (x) => x) => map(collection, iter).flat(1);
export const flatMapDeep = (collection, iter = (x) => x) => map(collection, iter).flat(Infinity);
export const flatMapDepth = (collection, iter = (x) => x, depth = 1) => map(collection, iter).flat(depth);

export function includes(collection, value, fromIndex = 0) {
  if (collection == null) return false;
  if (typeof collection === 'string') return collection.includes(String(value), fromIndex);
  if (Array.isArray(collection)) return collection.includes(value, fromIndex);
  if (collection instanceof Set || collection instanceof Map) return collection.has(value);
  return Object.values(collection).slice(fromIndex).includes(value);
}

export function invokeMap(collection, path, ...args) {
  return entriesOf(collection).map(([, v]) => {
    const fn = typeof path === 'function' ? path : v?.[path];
    return typeof fn === 'function' ? fn.apply(v, args) : undefined;
  });
}

export function orderBy(collection, iteratees = [(x) => x], orders = []) {
  const list = entriesOf(collection).map(([, v]) => v);
  const fns = (Array.isArray(iteratees) ? iteratees : [iteratees]).map(toIteratee);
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

export function sortBy(collection, ...iteratees) {
  const list = iteratees.flat();
  return orderBy(collection, list.length ? list : [(x) => x], []);
}

export function partition(collection, pred) {
  const fn = toIteratee(pred);
  const pass = [];
  const fail = [];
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

export function sample(collection) {
  const list = entriesOf(collection).map(([, v]) => v);
  return list.length ? list[Math.floor(Math.random() * list.length)] : undefined;
}

export function shuffle(collection) {
  const out = entriesOf(collection).map(([, v]) => v);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function sampleSize(collection, n = 1) {
  return shuffle(collection).slice(0, Math.max(0, Math.trunc(n)));
}

export function size(collection) {
  if (collection == null) return 0;
  if (typeof collection === 'string' || Array.isArray(collection) || isArrayLike(collection)) return collection.length;
  if (collection instanceof Map || collection instanceof Set) return collection.size;
  return Object.keys(collection).length;
}
