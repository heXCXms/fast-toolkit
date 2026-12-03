/** Lightweight, tree-shakable sequence, pipeline & reactive signal helpers. */

export interface Signal<T> {
  get(): T;
  set(next: T): void;
  update(updater: (current: T) => T): void;
  subscribe(listener: (value: T) => void): () => void;
}

/** Tree-shakable pipeline: passes `value` left-to-right through `fns`. */
export function pipe<A>(value: A): A;
export function pipe<A, B>(value: A, fn1: (a: A) => B): B;
export function pipe<A, B, C>(value: A, fn1: (a: A) => B, fn2: (b: B) => C): C;
export function pipe<A, B, C, D>(value: A, fn1: (a: A) => B, fn2: (b: B) => C, fn3: (c: C) => D): D;
export function pipe<A, B, C, D, E>(value: A, fn1: (a: A) => B, fn2: (b: B) => C, fn3: (c: C) => D, fn4: (d: D) => E): E;
export function pipe<A, B, C, D, E, F>(value: A, fn1: (a: A) => B, fn2: (b: B) => C, fn3: (c: C) => D, fn4: (d: D) => E, fn5: (e: E) => F): F;
export function pipe<A, B, C, D, E, F, G>(value: A, fn1: (a: A) => B, fn2: (b: B) => C, fn3: (c: C) => D, fn4: (d: D) => E, fn5: (e: E) => F, fn6: (f: F) => G): G;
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

/** Tiny framework-agnostic reactive signal container with get, set, update, and subscribe. */
export function createSignal<T>(initial: T): Signal<T> {
  let value = initial;
  const listeners = new Set<(v: T) => void>();
  return {
    get: () => value,
    set(next: T) {
      if (Object.is(value, next)) return;
      value = next;
      for (const fn of listeners) fn(value);
    },
    update(updater: (current: T) => T) {
      this.set(updater(value));
    },
    subscribe(listener: (v: T) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
