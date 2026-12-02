/** Lightweight, tree-shakable sequence & pipeline helpers. */

/** Tree-shakable pipeline: passes `value` left-to-right through `fns`. */
export function pipe<A>(value: A): A;
export function pipe<A, B>(value: A, fn1: (a: A) => B): B;
export function pipe<A, B, C>(value: A, fn1: (a: A) => B, fn2: (b: B) => C): C;
export function pipe<A, B, C, D>(value: A, fn1: (a: A) => B, fn2: (b: B) => C, fn3: (c: C) => D): D;
export function pipe<A, B, C, D, E>(value: A, fn1: (a: A) => B, fn2: (b: B) => C, fn3: (c: C) => D, fn4: (d: D) => E): E;
export function pipe(value: unknown, ...fns: Array<(v: any) => any>): unknown {
  let acc = value;
  for (let i = 0; i < fns.length; i++) acc = fns[i](acc);
  return acc;
}

/** Invokes `interceptor(value)` for side effects (logging/debugging) and returns `value`. */
export function tap<T>(value: T, interceptor: (value: T) => void): T {
  interceptor(value);
  return value;
}

/** Passes `value` into `interceptor(value)` and returns its transformed result. */
export const thru = <T, R>(value: T, interceptor: (value: T) => R): R => interceptor(value);

/** Lightweight explicit chain wrapper: `chain(val).thru(fn).value()`. */
export function chain<T>(value: T) {
  return {
    tap: (fn: (v: T) => void) => chain(tap(value, fn)),
    thru: <R>(fn: (v: T) => R) => chain(fn(value)),
    map: <R>(fn: (item: any, idx: number) => R) => chain(Array.isArray(value) ? value.map(fn) : value),
    filter: (fn: (item: any, idx: number) => boolean) => chain(Array.isArray(value) ? value.filter(fn) : value),
    value: () => value,
    valueOf: () => value,
    toJSON: () => value,
  };
}
