/** Lightweight, tree-shakable sequence & pipeline helpers. */

/** Tree-shakable alternative to `_.chain()`: passes `value` left-to-right through `fns`. */
export function pipe(value, ...fns) {
  let acc = value;
  for (let i = 0; i < fns.length; i++) acc = fns[i](acc);
  return acc;
}

/** Invokes `interceptor(value)` for side effects (logging/debugging) and returns `value`. */
export function tap(value, interceptor) {
  interceptor(value);
  return value;
}

/** Passes `value` into `interceptor(value)` and returns its transformed result. */
export const thru = (value, interceptor) => interceptor(value);

/** Lightweight Lodash-compatible explicit chain wrapper: `chain(val).thru(fn).value()`. */
export function chain(value) {
  return {
    tap: (fn) => chain(tap(value, fn)),
    thru: (fn) => chain(fn(value)),
    map: (fn) => chain(Array.isArray(value) ? value.map(fn) : value),
    filter: (fn) => chain(Array.isArray(value) ? value.filter(fn) : value),
    value: () => value,
    valueOf: () => value,
    toJSON: () => value,
  };
}
