export const now = (): number => Date.now();

/** Formats milliseconds into a compact human-readable duration (`"2m 15s"`). */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0ms';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const s = Math.floor(ms / 1000) % 60;
  const m = Math.floor(ms / 60000) % 60;
  const h = Math.floor(ms / 3600000) % 24;
  const d = Math.floor(ms / 86400000);
  const parts: string[] = [];
  if (d) parts.push(`${d}d`);
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  if (s || !parts.length) parts.push(`${s}s`);
  return parts.join(' ');
}

/** Formats a timestamp or Date into a localized relative string (e.g. `"2 hours ago"`, `"in 3 days"`). */
export function relativeTime(
  date: Date | number | string,
  baseDate: Date | number | string = Date.now(),
  locale = 'en'
): string {
  const targetMs = date instanceof Date ? date.getTime() : new Date(date).getTime();
  const baseMs = baseDate instanceof Date ? baseDate.getTime() : new Date(baseDate).getTime();
  if (!Number.isFinite(targetMs) || !Number.isFinite(baseMs)) return '';

  const diffSec = Math.round((targetMs - baseMs) / 1000);
  const absSec = Math.abs(diffSec);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  if (absSec < 60) return rtf.format(diffSec, 'second');
  const diffMin = Math.round(diffSec / 60);
  if (Math.abs(diffMin) < 60) return rtf.format(diffMin, 'minute');
  const diffHour = Math.round(diffSec / 3600);
  if (Math.abs(diffHour) < 24) return rtf.format(diffHour, 'hour');
  const diffDay = Math.round(diffSec / 86400);
  if (Math.abs(diffDay) < 30) return rtf.format(diffDay, 'day');
  const diffMonth = Math.round(diffSec / 2592000);
  if (Math.abs(diffMonth) < 12) return rtf.format(diffMonth, 'month');
  return rtf.format(Math.round(diffSec / 31536000), 'year');
}
