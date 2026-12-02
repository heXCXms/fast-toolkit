const HTML_ESCAPE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const HTML_UNESCAPE = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x27;': "'" };
const WORD_RE = /[A-Z]{2,}(?=[A-Z][a-z]+[0-9]*|\b)|[A-Z]?[a-z]+[0-9]*|[A-Z]+|[0-9]+/g;
const DEBURR_RE = /[\u0300-\u036f]/g;
const HTML_ESC_RE = /[&<>"']/g;
const HTML_UNESC_RE = /&(amp|lt|gt|quot|#39|#x27);/g;
const REGEXP_ESC_RE = /[\\^$.*+?()[\]{}|]/g;
const SLUG_NON_ALNUM_RE = /[^a-z0-9]+/g;
const HTML_TAG_RE = /<[^>]*>/g;
const WHITESPACE_RE = /\s+/;

export const words = (str = '', pattern) => {
  const s = str == null ? '' : String(str);
  return s.match(pattern || WORD_RE) || [];
};

export const lowerFirst = (str = '') => {
  const s = str == null ? '' : String(str);
  return s ? s[0].toLowerCase() + s.slice(1) : '';
};

export const upperFirst = (str = '') => {
  const s = str == null ? '' : String(str);
  return s ? s[0].toUpperCase() + s.slice(1) : '';
};

export const capitalize = (str = '') => {
  const s = str == null ? '' : String(str);
  return s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : '';
};

export const camelCase = (str = '') =>
  words(deburr(str))
    .map((w, i) => (i === 0 ? w.toLowerCase() : capitalize(w)))
    .join('');

export const kebabCase = (str = '') => words(deburr(str)).map((w) => w.toLowerCase()).join('-');
export const snakeCase = (str = '') => words(deburr(str)).map((w) => w.toLowerCase()).join('_');
export const lowerCase = (str = '') => words(deburr(str)).map((w) => w.toLowerCase()).join(' ');
export const upperCase = (str = '') => words(deburr(str)).map((w) => w.toUpperCase()).join(' ');
export const startCase = (str = '') => words(deburr(str)).map(upperFirst).join(' ');

export const deburr = (str = '') =>
  (str == null ? '' : String(str)).normalize('NFD').replace(DEBURR_RE, '');

export const endsWith = (str = '', target = '', pos) => String(str).endsWith(target, pos);
export const startsWith = (str = '', target = '', pos = 0) => String(str).startsWith(target, pos);

export const escape = (str = '') => String(str ?? '').replace(HTML_ESC_RE, (c) => HTML_ESCAPE[c]);
export const unescape = (str = '') => String(str ?? '').replace(HTML_UNESC_RE, (m) => HTML_UNESCAPE[m]);
export const escapeRegExp = (str = '') => String(str ?? '').replace(REGEXP_ESC_RE, '\\$&');

export function pad(str = '', length = 0, chars = ' ') {
  const s = String(str ?? '');
  if (s.length >= length || !chars) return s;
  const total = length - s.length;
  const left = Math.floor(total / 2);
  return padStart(padEnd(s, s.length + (total - left), chars), length, chars);
}

export const padStart = (str = '', length = 0, chars = ' ') => String(str ?? '').padStart(length, chars);
export const padEnd = (str = '', length = 0, chars = ' ') => String(str ?? '').padEnd(length, chars);
export const repeat = (str = '', n = 1) => (n > 0 ? String(str ?? '').repeat(Math.trunc(n)) : '');
export const replace = (str = '', pattern, replacement) => String(str ?? '').replace(pattern, replacement);
export const split = (str = '', sep, limit) => String(str ?? '').split(sep, limit);
export const toLower = (str = '') => String(str ?? '').toLowerCase();
export const toUpper = (str = '') => String(str ?? '').toUpperCase();

export function trim(str = '', chars) {
  const s = String(str ?? '');
  if (chars === undefined) return s.trim();
  const re = new RegExp(`^[${escapeRegExp(chars)}]+|[${escapeRegExp(chars)}]+$`, 'g');
  return s.replace(re, '');
}

export function trimStart(str = '', chars) {
  const s = String(str ?? '');
  if (chars === undefined) return s.trimStart();
  return s.replace(new RegExp(`^[${escapeRegExp(chars)}]+`, 'g'), '');
}

export function trimEnd(str = '', chars) {
  const s = String(str ?? '');
  if (chars === undefined) return s.trimEnd();
  return s.replace(new RegExp(`[${escapeRegExp(chars)}]+$`, 'g'), '');
}

export function truncate(str = '', { length = 30, omission = '...', separator } = {}) {
  const s = String(str ?? '');
  if (s.length <= length) return s;
  const end = Math.max(0, length - omission.length);
  let slice = s.slice(0, end);
  if (separator !== undefined) {
    const idx = typeof separator === 'string' ? slice.lastIndexOf(separator) : slice.search(separator);
    if (idx > -1) slice = slice.slice(0, idx);
  }
  return slice + omission;
}

/* ---------- Unique Modern String Utilities ---------- */

/** Converts any text into a clean, URL-safe slug (e.g. `"Hello, World! 2026"` -> `"hello-world-2026"`). */
export function slugify(str = '', separator = '-') {
  const s = deburr(str).toLowerCase().trim().replace(SLUG_NON_ALNUM_RE, separator);
  if (separator === '-') return s.replace(/^-+|-+$/g, '');
  const esc = escapeRegExp(separator);
  return s.replace(new RegExp(`^${esc}+|${esc}+$`, 'g'), '');
}

/** Masks sensitive strings such as phone numbers, tokens, or IDs while keeping visible prefix/suffix characters. */
export function mask(str = '', { start = 2, end = 2, char = '*' } = {}) {
  const s = String(str ?? '');
  if (!s) return '';
  if (start + end >= s.length) return char.repeat(s.length);
  return s.slice(0, start) + char.repeat(s.length - start - end) + (end > 0 ? s.slice(-end) : '');
}

/** Truncates text cleanly by word count instead of cutting mid-word. */
export function truncateWords(str = '', maxWords = 12, omission = '...') {
  const s = String(str ?? '').trim();
  if (!s) return '';
  const list = s.split(WHITESPACE_RE);
  return list.length <= maxWords ? s : list.slice(0, Math.max(0, maxWords)).join(' ') + omission;
}

/** Strips HTML tags from a string safely without DOM overhead. */
export const stripHtml = (str = '') => String(str ?? '').replace(HTML_TAG_RE, '').trim();

/** Formats a byte count into a human-readable string (`"1.46 MB"`). */
export function formatBytes(bytes, decimals = 2) {
  if (!Number.isFinite(bytes) || bytes === 0) return '0 B';
  const sign = bytes < 0 ? '-' : '';
  const abs = Math.abs(bytes);
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const i = Math.min(Math.floor(Math.log(abs) / Math.log(k)), units.length - 1);
  const val = parseFloat((abs / k ** i).toFixed(Math.max(0, decimals)));
  return `${sign}${val} ${units[i]}`;
}
