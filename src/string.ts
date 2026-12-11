import { baseGet, isSafeKey } from './internal/helpers.ts';

const HTML_ESCAPE: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const HTML_UNESCAPE: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x27;': "'" };
const WORD_RE = /[A-Z]{2,}(?=[A-Z][a-z]+[0-9]*|\b)|[A-Z]?[a-z]+[0-9]*|[A-Z]+|[0-9]+/g;
const DEBURR_RE = /[\u0300-\u036f]/g;
const HTML_ESC_RE = /[&<>"']/g;
const HTML_UNESC_RE = /&(amp|lt|gt|quot|#39|#x27);/g;
const REGEXP_ESC_RE = /[\\^$.*+?()[\]{}|]/g;
const SLUG_NON_ALNUM_RE = /[^a-z0-9]+/g;
const HTML_TAG_RE = /<[^>]*>/g;
const WHITESPACE_RE = /\s+/;
const INTERPOLATE_RE = /\{\{\s*([^}]+?)\s*\}\}|\{([a-zA-Z0-9_.$[\]]+)\}/g;
const ANSI_RE = /\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g;

export const words = (str = '', pattern?: RegExp): string[] => {
  const s = str == null ? '' : String(str);
  return s.match(pattern || WORD_RE) || [];
};

export const lowerFirst = (str = ''): string => {
  const s = str == null ? '' : String(str);
  return s ? s[0].toLowerCase() + s.slice(1) : '';
};

export const upperFirst = (str = ''): string => {
  const s = str == null ? '' : String(str);
  return s ? s[0].toUpperCase() + s.slice(1) : '';
};

export const capitalize = (str = ''): string => {
  const s = str == null ? '' : String(str);
  return s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : '';
};

export const camelCase = (str = ''): string =>
  words(deburr(str))
    .map((w, i) => (i === 0 ? w.toLowerCase() : capitalize(w)))
    .join('');

export const kebabCase = (str = ''): string => words(deburr(str)).map((w) => w.toLowerCase()).join('-');
export const snakeCase = (str = ''): string => words(deburr(str)).map((w) => w.toLowerCase()).join('_');
export const lowerCase = (str = ''): string => words(deburr(str)).map((w) => w.toLowerCase()).join(' ');
export const upperCase = (str = ''): string => words(deburr(str)).map((w) => w.toUpperCase()).join(' ');
export const startCase = (str = ''): string => words(deburr(str)).map(upperFirst).join(' ');

export const deburr = (str = ''): string =>
  (str == null ? '' : String(str)).normalize('NFD').replace(DEBURR_RE, '');

export const endsWith = (str = '', target = '', pos?: number): boolean => String(str).endsWith(target, pos);
export const startsWith = (str = '', target = '', pos = 0): boolean => String(str).startsWith(target, pos);

export const escape = (str = ''): string => String(str ?? '').replace(HTML_ESC_RE, (c) => HTML_ESCAPE[c]);
export const unescape = (str = ''): string => String(str ?? '').replace(HTML_UNESC_RE, (m) => HTML_UNESCAPE[m]);
export const escapeRegExp = (str = ''): string => String(str ?? '').replace(REGEXP_ESC_RE, '\\$&');

export function pad(str = '', length = 0, chars = ' '): string {
  const s = String(str ?? '');
  if (s.length >= length || !chars) return s;
  const total = length - s.length;
  const left = Math.floor(total / 2);
  return padStart(padEnd(s, s.length + (total - left), chars), length, chars);
}

export const padStart = (str = '', length = 0, chars = ' '): string => String(str ?? '').padStart(length, chars);
export const padEnd = (str = '', length = 0, chars = ' '): string => String(str ?? '').padEnd(length, chars);
export const repeat = (str = '', n = 1): string => (n > 0 ? String(str ?? '').repeat(Math.trunc(n)) : '');
export const replace = (str: string, pattern: string | RegExp, replacement: string): string =>
  String(str ?? '').replace(pattern, replacement);
export const split = (str: string, sep: string | RegExp, limit?: number): string[] =>
  String(str ?? '').split(sep, limit);
export const toLower = (str = ''): string => String(str ?? '').toLowerCase();
export const toUpper = (str = ''): string => String(str ?? '').toUpperCase();

export function trim(str = '', chars?: string): string {
  const s = String(str ?? '');
  if (chars === undefined) return s.trim();
  const re = new RegExp(`^[${escapeRegExp(chars)}]+|[${escapeRegExp(chars)}]+$`, 'g');
  return s.replace(re, '');
}

export function trimStart(str = '', chars?: string): string {
  const s = String(str ?? '');
  if (chars === undefined) return s.trimStart();
  return s.replace(new RegExp(`^[${escapeRegExp(chars)}]+`, 'g'), '');
}

export function trimEnd(str = '', chars?: string): string {
  const s = String(str ?? '');
  if (chars === undefined) return s.trimEnd();
  return s.replace(new RegExp(`[${escapeRegExp(chars)}]+$`, 'g'), '');
}

export function truncate(
  str = '',
  { length = 30, omission = '...', separator }: { length?: number; omission?: string; separator?: string | RegExp } = {}
): string {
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
export function slugify(str = '', separator = '-'): string {
  const s = deburr(str).toLowerCase().trim().replace(SLUG_NON_ALNUM_RE, separator);
  if (separator === '-') return s.replace(/^-+|-+$/g, '');
  const esc = escapeRegExp(separator);
  return s.replace(new RegExp(`^${esc}+|${esc}+$`, 'g'), '');
}

/** Masks sensitive strings such as phone numbers, tokens, or IDs while keeping visible prefix/suffix characters. */
export function mask(str = '', { start = 2, end = 2, char = '*' }: { start?: number; end?: number; char?: string } = {}): string {
  const s = String(str ?? '');
  if (!s) return '';
  if (start + end >= s.length) return char.repeat(s.length);
  return s.slice(0, start) + char.repeat(s.length - start - end) + (end > 0 ? s.slice(-end) : '');
}

/** Truncates text cleanly by word count instead of cutting mid-word. */
export function truncateWords(str = '', maxWords = 12, omission = '...'): string {
  const s = String(str ?? '').trim();
  if (!s) return '';
  const list = s.split(WHITESPACE_RE);
  return list.length <= maxWords ? s : list.slice(0, Math.max(0, maxWords)).join(' ') + omission;
}

/** Strips HTML tags from a string safely without DOM overhead. */
export const stripHtml = (str = ''): string => String(str ?? '').replace(HTML_TAG_RE, '').trim();

/** Formats a byte count into a human-readable string (`"1.46 MB"`). */
export function formatBytes(bytes: number, decimals = 2): string {
  if (!Number.isFinite(bytes) || bytes === 0) return '0 B';
  const sign = bytes < 0 ? '-' : '';
  const abs = Math.abs(bytes);
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const i = Math.min(Math.floor(Math.log(abs) / Math.log(k)), units.length - 1);
  const val = parseFloat((abs / k ** i).toFixed(Math.max(0, decimals)));
  return `${sign}${val} ${units[i]}`;
}

/** Safely interpolates `{{path}}` or `{path}` placeholders from `data` without `eval` or `Function`. */
export function interpolate(template = '', data: Record<string, unknown> = {}, fallback = ''): string {
  return String(template ?? '').replace(INTERPOLATE_RE, (_m, doubleKey, singleKey) => {
    const key = String(doubleKey ?? singleKey).trim();
    const val = baseGet(data, key);
    return val === undefined || val === null ? fallback : String(val);
  });
}

export interface FuzzyMatchResult {
  matched: boolean;
  score: number;
}

/** Scores ordered character-proximity matches for instant command palettes and typeahead search. */
export function fuzzyMatch(query = '', target = ''): FuzzyMatchResult {
  const q = String(query ?? '').toLowerCase();
  const t = String(target ?? '').toLowerCase();
  if (!q) return { matched: true, score: 1 };
  if (!t || q.length > t.length) return { matched: false, score: 0 };

  let qi = 0;
  let consecutive = 0;
  let bonus = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      consecutive++;
      bonus += consecutive + (ti === 0 || /[\s_-]/.test(t[ti - 1]) ? 2 : 0);
      qi++;
    } else {
      consecutive = 0;
    }
  }
  if (qi !== q.length) return { matched: false, score: 0 };
  const raw = bonus / (q.length * 3 + (t.length - q.length) * 0.25);
  return { matched: true, score: Math.min(1, Number(raw.toFixed(2))) };
}

/** Removes ANSI terminal color and escape sequences from CLI output strings. */
export const stripAnsi = (str = ''): string => String(str ?? '').replace(ANSI_RE, '');

export interface CsvOptions {
  delimiter?: string;
  headers?: string[];
}

/** Serializes an array of objects into an RFC-4180 compliant CSV string. */
export function toCsv(rows: ReadonlyArray<Record<string, unknown>>, { delimiter = ',', headers }: CsvOptions = {}): string {
  if (!Array.isArray(rows) || !rows.length) return '';
  const cols = headers?.length ? headers : Object.keys(rows[0] || {});
  const esc = (val: unknown): string => {
    const s = val == null ? '' : String(val);
    return s.includes(delimiter) || s.includes('"') || s.includes('\n') || s.includes('\r')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  const lines = [cols.map(esc).join(delimiter)];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i] || {};
    lines.push(cols.map((c) => esc(row[c])).join(delimiter));
  }
  return lines.join('\n');
}

/** Parses RFC-4180 CSV text into an array of keyed record objects (with prototype-safe keys). */
export function parseCsv(
  csv = '',
  { delimiter = ',', headers }: CsvOptions = {}
): Array<Record<string, string>> {
  const input = String(csv ?? '').trim();
  if (!input) return [];

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  rows.push(row);

  if (!rows.length) return [];
  const cols = headers?.length ? headers : rows.shift()!;
  return rows.map((vals) => {
    const obj: Record<string, string> = {};
    for (let i = 0; i < cols.length; i++) {
      const k = cols[i];
      if (isSafeKey(k)) obj[k] = vals[i] ?? '';
    }
    return obj;
  });
}

/** Splits text into user-perceived grapheme clusters via native `Intl.Segmenter` (handles emojis & ZWJ sequences safely). */
export function graphemes(str = '', locale = 'en'): string[] {
  const s = str == null ? '' : String(str);
  if (!s) return [];
  const Seg = (Intl as { Segmenter?: new (loc: string, opts: { granularity: string }) => { segment: (text: string) => Iterable<{ segment: string }> } }).Segmenter;
  if (typeof Seg === 'function') {
    return Array.from(new Seg(locale, { granularity: 'grapheme' }).segment(s), (item) => item.segment);
  }
  return Array.from(s);
}

/** Extracts locale-aware words via native `Intl.Segmenter` (works accurately across Latin, CJK, and multi-script text). */
export function segmentWords(str = '', locale = 'en'): string[] {
  const s = str == null ? '' : String(str);
  if (!s) return [];
  const Seg = (Intl as { Segmenter?: new (loc: string, opts: { granularity: string }) => { segment: (text: string) => Iterable<{ segment: string; isWordLike?: boolean }> } }).Segmenter;
  if (typeof Seg === 'function') {
    const out: string[] = [];
    for (const part of new Seg(locale, { granularity: 'word' }).segment(s)) {
      if (part.isWordLike) out.push(part.segment);
    }
    return out;
  }
  return words(s);
}

/** Formats arrays into natural-language lists (`"Ada, Linus, and Grace"`) via native `Intl.ListFormat`. */
export function formatList(
  items: Iterable<unknown>,
  {
    locale = 'en-US',
    style = 'long',
    type = 'conjunction',
  }: { locale?: string; style?: 'long' | 'short' | 'narrow'; type?: 'conjunction' | 'disjunction' | 'unit' } = {}
): string {
  const list = Array.from(items || [], (v) => String(v ?? '')).filter(Boolean);
  if (!list.length) return '';
  const LF = (Intl as { ListFormat?: new (loc: string, opts: { style: string; type: string }) => { format: (v: string[]) => string } }).ListFormat;
  if (typeof LF === 'function') {
    return new LF(locale, { style, type }).format(list);
  }
  return list.join(', ');
}

/** Formats count-sensitive singular/plural labels using `Intl.PluralRules`. */
export function pluralize(
  count: number,
  singular: string,
  plural?: string,
  { includeCount = true, locale = 'en-US' }: { includeCount?: boolean; locale?: string } = {}
): string {
  const n = Number(count);
  const category = typeof Intl.PluralRules === 'function' ? new Intl.PluralRules(locale).select(n) : n === 1 ? 'one' : 'other';
  const word = category === 'one' ? singular : plural ?? (singular.endsWith('s') ? `${singular}es` : `${singular}s`);
  return includeCount ? `${n} ${word}` : word;
}

/** Masks the local part of an email address for privacy-safe logs and UI (`alex.dev@example.com` -> `al*****v@example.com`). */
export function maskEmail(email = '', visibleChars = 2): string {
  const s = String(email ?? '').trim();
  const atIdx = s.indexOf('@');
  if (atIdx <= 0 || atIdx === s.length - 1) return s;
  const local = s.slice(0, atIdx);
  const domain = s.slice(atIdx + 1);
  const keep = Math.max(1, Math.min(Math.trunc(visibleChars), Math.max(1, local.length - 1)));
  if (local.length <= 2) return `${local[0]}*@${domain}`;
  const tailChar = local.length > keep + 1 ? local[local.length - 1] : '';
  const stars = '*'.repeat(Math.max(2, local.length - keep - tailChar.length));
  return `${local.slice(0, keep)}${stars}${tailChar}@${domain}`;
}
