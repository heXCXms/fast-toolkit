export function after(n, fn) {
  let count = Math.trunc(n);
  return function (...args) {
    if (--count < 1) return fn.apply(this, args);
  };
}

export function before(n, fn) {
  let count = Math.trunc(n);
  let result;
  return function (...args) {
    if (--count > 0) result = fn.apply(this, args);
    return result;
  };
}

export const ary = (fn, n = fn.length) =>
  function (...args) {
    return fn.apply(this, args.slice(0, Math.max(0, Math.trunc(n))));
  };

export const unary = (fn) => ary(fn, 1);

export const bind = (fn, thisArg, ...partials) => fn.bind(thisArg, ...partials);

export function curry(fn, arity = fn.length) {
  return function curried(...args) {
    if (args.length >= arity) return fn.apply(this, args);
    return (...more) => curried.apply(this, [...args, ...more]);
  };
}

export function curryRight(fn, arity = fn.length) {
  return function curried(...args) {
    if (args.length >= arity) return fn.apply(this, args.slice(-arity));
    return (...more) => curried.apply(this, [...more, ...args]);
  };
}

export function debounce(fn, wait = 0, { leading = false, trailing = true, maxWait } = {}) {
  let timer = null;
  let lastArgs = null;
  let lastThis = null;
  let lastCallTime = 0;
  let lastInvokeTime = 0;
  let result;

  const invoke = (time) => {
    const args = lastArgs;
    const ctx = lastThis;
    lastArgs = lastThis = null;
    lastInvokeTime = time;
    result = fn.apply(ctx, args);
    return result;
  };

  const startTimer = (delay) => {
    clearTimeout(timer);
    timer = setTimeout(onTimeout, delay);
  };

  const remainingWait = (time) => {
    const sinceCall = time - lastCallTime;
    const sinceInvoke = time - lastInvokeTime;
    const waitLeft = wait - sinceCall;
    return maxWait !== undefined ? Math.min(waitLeft, maxWait - sinceInvoke) : waitLeft;
  };

  const shouldInvoke = (time) => {
    const sinceCall = time - lastCallTime;
    const sinceInvoke = time - lastInvokeTime;
    return lastCallTime === 0 || sinceCall >= wait || sinceCall < 0 || (maxWait !== undefined && sinceInvoke >= maxWait);
  };

  const onTimeout = () => {
    const time = Date.now();
    if (shouldInvoke(time)) {
      timer = null;
      if (trailing && lastArgs) return invoke(time);
      lastArgs = lastThis = null;
      return result;
    }
    startTimer(remainingWait(time));
  };

  function debounced(...args) {
    const time = Date.now();
    const isInvoking = shouldInvoke(time);
    lastArgs = args;
    lastThis = this;
    lastCallTime = time;

    if (isInvoking && timer === null) {
      lastInvokeTime = time;
      startTimer(wait);
      return leading ? invoke(time) : result;
    }
    if (maxWait !== undefined && timer !== null && time - lastInvokeTime >= maxWait) {
      startTimer(wait);
      return invoke(time);
    }
    if (timer === null) startTimer(wait);
    return result;
  }

  debounced.cancel = () => {
    clearTimeout(timer);
    timer = null;
    lastArgs = lastThis = null;
    lastCallTime = lastInvokeTime = 0;
  };

  debounced.flush = () => (timer === null ? result : (clearTimeout(timer), (timer = null), trailing && lastArgs ? invoke(Date.now()) : result));

  return debounced;
}

export const throttle = (fn, wait = 0, { leading = true, trailing = true } = {}) =>
  debounce(fn, wait, { leading, trailing, maxWait: wait });

export const defer = (fn, ...args) => setTimeout(() => fn(...args), 1);
export const delay = (fn, wait, ...args) => setTimeout(() => fn(...args), wait);

export const flip = (fn) =>
  function (...args) {
    return fn.apply(this, args.reverse());
  };

/** Memoizes a function with optional `resolver`, `ttl` (ms), and `maxSize` (LRU eviction) to prevent memory leaks. */
export function memoize(fn, options) {
  const opts = typeof options === 'function' ? { resolver: options } : options || {};
  const { resolver, ttl, maxSize } = opts;
  const cache = new Map();

  function memoized(...args) {
    const key = resolver ? resolver.apply(this, args) : args[0];
    if (cache.has(key)) {
      const entry = cache.get(key);
      if (ttl == null || Date.now() - entry.ts < ttl) {
        if (maxSize) {
          cache.delete(key);
          cache.set(key, entry);
        }
        return entry.val;
      }
      cache.delete(key);
    }
    const val = fn.apply(this, args);
    if (maxSize && cache.size >= maxSize) {
      const oldestKey = cache.keys().next().value;
      cache.delete(oldestKey);
    }
    cache.set(key, { val, ts: Date.now() });
    return val;
  }
  memoized.cache = cache;
  return memoized;
}

export const negate = (pred) =>
  function (...args) {
    return !pred.apply(this, args);
  };

export const once = (fn) => before(2, fn);

export const overArgs = (fn, ...transforms) => {
  const fns = transforms.flat();
  return function (...args) {
    return fn.apply(this, args.map((a, i) => (fns[i] ? fns[i](a) : a)));
  };
};

export const partial = (fn, ...partials) =>
  function (...args) {
    return fn.apply(this, [...partials, ...args]);
  };

export const partialRight = (fn, ...partials) =>
  function (...args) {
    return fn.apply(this, [...args, ...partials]);
  };

export const rearg = (fn, ...indexes) => {
  const order = indexes.flat();
  return function (...args) {
    const next = order.map((idx) => args[idx]);
    return fn.apply(this, next);
  };
};

export const rest = (fn, start = fn.length - 1) =>
  function (...args) {
    const head = args.slice(0, start);
    const tail = args.slice(start);
    return fn.apply(this, [...head, tail]);
  };

export const spread = (fn) =>
  function (args) {
    return fn.apply(this, Array.isArray(args) ? args : []);
  };

export const wrap = (value, wrapper) => partial(wrapper, value);
