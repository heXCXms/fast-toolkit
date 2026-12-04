export function clamp(number: number, lower: number, upper?: number): number {
  if (upper === undefined) return Math.min(number, lower);
  const lo = Math.min(lower, upper);
  const hi = Math.max(lower, upper);
  return Math.min(Math.max(number, lo), hi);
}

export function inRange(number: number, start: number, end?: number): boolean {
  if (end === undefined) {
    end = start;
    start = 0;
  }
  const lo = Math.min(start, end);
  const hi = Math.max(start, end);
  return number >= lo && number < hi;
}

export function random(lower: number | boolean = 0, upper = 1, floating?: boolean): number {
  if (arguments.length === 1) {
    if (typeof lower === 'boolean') {
      floating = lower;
      lower = 0;
      upper = 1;
    } else {
      upper = lower;
      lower = 0;
    }
  }
  const lo = Math.min(lower as number, upper);
  const hi = Math.max(lower as number, upper);
  const isFloat = floating || !Number.isInteger(lo) || !Number.isInteger(hi);
  if (isFloat) return lo + Math.random() * (hi - lo);
  return Math.floor(Math.random() * (hi - lo + 1)) + lo;
}

/** Guaranteed inclusive random integer between `min` and `max`. */
export const randomInt = (min: number, max: number): number => random(Math.ceil(min), Math.floor(max), false);

/** Formats numeric amounts into locale-aware currency strings via native `Intl.NumberFormat`. */
export function formatCurrency(
  amount: number,
  currency = 'USD',
  locale = 'en-US',
  options: Intl.NumberFormatOptions = {}
): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency, ...options }).format(amount);
}

/** Formats numbers into compact (`1.3M`), unit, percentage, or decimal strings via native `Intl.NumberFormat`. */
export function formatNumber(
  value: number,
  locale = 'en-US',
  options: Intl.NumberFormatOptions = {}
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}
