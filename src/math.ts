import { toIteratee } from './internal/helpers.ts';
import type { Iteratee } from './internal/helpers.ts';

const roundBy = (fn: (n: number) => number, n: number, precision = 0): number => {
  const factor = 10 ** Math.trunc(precision);
  return fn(n * factor) / factor;
};

export const add = (a: number, b: number): number => a + b;
export const subtract = (a: number, b: number): number => a - b;
export const multiply = (a: number, b: number): number => a * b;
export const divide = (a: number, b: number): number => a / b;
export const ceil = (n: number, precision = 0): number => roundBy(Math.ceil, n, precision);
export const floor = (n: number, precision = 0): number => roundBy(Math.floor, n, precision);
export const round = (n: number, precision = 0): number => roundBy(Math.round, n, precision);

export function sum(arr: readonly number[]): number {
  if (!Array.isArray(arr)) return 0;
  let total = 0;
  for (let i = 0; i < arr.length; i++) if (arr[i] !== undefined) total += Number(arr[i]);
  return total;
}

export function sumBy<T>(arr: readonly T[], iter: Iteratee<T, number> = (x) => x as unknown as number): number {
  if (!Array.isArray(arr)) return 0;
  const fn = toIteratee(iter);
  let total = 0;
  for (let i = 0; i < arr.length; i++) {
    const val = fn(arr[i], i, arr);
    if (val !== undefined) total += Number(val);
  }
  return total;
}

export const mean = (arr: readonly number[]): number => (Array.isArray(arr) && arr.length ? sum(arr) / arr.length : NaN);
export const meanBy = <T>(arr: readonly T[], iter?: Iteratee<T, number>): number =>
  Array.isArray(arr) && arr.length ? sumBy(arr, iter) / arr.length : NaN;

export function max<T>(arr: readonly T[]): T | undefined {
  if (!Array.isArray(arr) || !arr.length) return undefined;
  let best = arr[0];
  for (let i = 1; i < arr.length; i++) if (arr[i] > best) best = arr[i];
  return best;
}

export function maxBy<T>(arr: readonly T[], iter: Iteratee<T> = (x) => x): T | undefined {
  if (!Array.isArray(arr) || !arr.length) return undefined;
  const fn = toIteratee(iter);
  let bestItem = arr[0];
  let bestVal = fn(arr[0]);
  for (let i = 1; i < arr.length; i++) {
    const val = fn(arr[i]);
    if (val > bestVal) {
      bestVal = val;
      bestItem = arr[i];
    }
  }
  return bestItem;
}

export function min<T>(arr: readonly T[]): T | undefined {
  if (!Array.isArray(arr) || !arr.length) return undefined;
  let best = arr[0];
  for (let i = 1; i < arr.length; i++) if (arr[i] < best) best = arr[i];
  return best;
}

export function minBy<T>(arr: readonly T[], iter: Iteratee<T> = (x) => x): T | undefined {
  if (!Array.isArray(arr) || !arr.length) return undefined;
  const fn = toIteratee(iter);
  let bestItem = arr[0];
  let bestVal = fn(arr[0]);
  for (let i = 1; i < arr.length; i++) {
    const val = fn(arr[i]);
    if (val < bestVal) {
      bestVal = val;
      bestItem = arr[i];
    }
  }
  return bestItem;
}

/** Computes the statistical median of a numeric array. */
export function median(arr: readonly number[]): number {
  if (!Array.isArray(arr) || !arr.length) return NaN;
  const sorted = arr.map(Number).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Calculates `(part / total) * 100` rounded to `decimals`, safely returning `0` if `total === 0`. */
export function percent(part: number, total: number, decimals = 2): number {
  if (!total) return 0;
  return round((part / total) * 100, decimals);
}
