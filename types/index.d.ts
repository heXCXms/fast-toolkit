export type Iteratee<T, R = unknown> =
  | ((value: T, indexOrKey?: any, collection?: any) => R)
  | keyof T
  | string
  | [string, unknown]
  | Partial<T>;

export type Comparator<T> = (a: T, b: T) => boolean;
export type Path = string | ReadonlyArray<string | number | symbol>;

export interface DebounceOptions {
  leading?: boolean;
  trailing?: boolean;
  maxWait?: number;
}

export interface DebouncedFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): ReturnType<T> | undefined;
  cancel(): void;
  flush(): ReturnType<T> | undefined;
}

export interface MemoizeOptions<T extends (...args: any[]) => any> {
  resolver?: (...args: Parameters<T>) => unknown;
  ttl?: number;
  maxSize?: number;
}

export interface MemoizedFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): ReturnType<T>;
  cache: Map<unknown, { val: ReturnType<T>; ts: number }>;
}

export interface RetryOptions {
  attempts?: number;
  delay?: number;
  backoff?: number;
  onRetry?: (error: unknown, attempt: number, waitMs: number) => void;
}

export interface PaginationResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface DiffResult {
  added: Record<string, unknown>;
  removed: Record<string, unknown>;
  changed: Record<string, { from: unknown; to: unknown } | DiffResult>;
}

export interface PollOptions {
  interval?: number;
  maxAttempts?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface AsyncQueue {
  add<T>(task: () => Promise<T> | T): Promise<T>;
  pause(): void;
  resume(): void;
  readonly size: number;
  readonly activeCount: number;
}

export interface CircuitBreakerOptions {
  failureThreshold?: number;
  cooldownMs?: number;
}

export interface FuzzyMatchResult {
  matched: boolean;
  score: number;
}

export interface CsvOptions {
  delimiter?: string;
  headers?: string[];
}

export interface Signal<T> {
  get(): T;
  set(next: T): void;
  update(updater: (current: T) => T): void;
  subscribe(listener: (value: T) => void): () => void;
}

export interface Emitter<Events extends Record<string, unknown[]> = Record<string, any[]>> {
  on<K extends keyof Events>(event: K, listener: (...args: Events[K]) => void): () => void;
  once<K extends keyof Events>(event: K, listener: (...args: Events[K]) => void): () => void;
  off<K extends keyof Events>(event: K, listener: (...args: Events[K]) => void): void;
  emit<K extends keyof Events>(event: K, ...args: Events[K]): void;
  clear(event?: keyof Events): void;
}

export type ImageFormat = 'png' | 'jpeg' | 'webp' | 'gif' | 'avif' | 'heic' | 'svg' | 'bmp' | 'ico';

export interface ImageDimensions {
  width: number;
  height: number;
  format: ImageFormat;
}

export interface ParsedDataUrl {
  mimeType: string;
  isBase64: boolean;
  bytes: Uint8Array;
  text: string;
}

export interface ConvertImageOptions {
  format?: 'image/jpeg' | 'image/png' | 'image/webp' | 'jpeg' | 'png' | 'webp';
  quality?: number;
  maxWidth?: number;
  maxHeight?: number;
  output?: 'blob' | 'base64' | 'dataUrl';
}

export interface HeicToJpgOptions {
  quality?: number;
  maxWidth?: number;
  maxHeight?: number;
  output?: 'blob' | 'base64' | 'dataUrl';
  decoder?: (bytes: Uint8Array) => Promise<Blob | Uint8Array | ArrayBuffer>;
}

export interface JwtParts<T = Record<string, unknown>> {
  header: Record<string, unknown>;
  payload: T;
  signature: string;
  isExpired: boolean;
}

export interface TtlCache<K, V> {
  get(key: K): V | undefined;
  set(key: K, value: V, customTtl?: number): void;
  has(key: K): boolean;
  delete(key: K): boolean;
  clear(): void;
  readonly size: number;
}

export interface Stopwatch {
  elapsedMs(): number;
  lap(): number;
  reset(): void;
}

export interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
}

export interface SettledSummary<R> {
  fulfilled: R[];
  rejected: unknown[];
  results: PromiseSettledResult<R>[];
}

export type HmacEncoding = 'hex' | 'base64' | 'base64url';
export type CompressionEncoding = 'gzip' | 'deflate' | 'deflate-raw';

export type ToastPosition =
  | 'top-right'
  | 'top-left'
  | 'top-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'bottom-center';

export type ToastType = 'error' | 'success' | 'warning' | 'info';

export interface ToastCustomPosition {
  top?: string;
  right?: string;
  bottom?: string;
  left?: string;
  transform?: string;
}

export interface ToastOptions {
  html?: string;
  htmlUrl?: string;
  data?: Record<string, unknown>;
  title?: string;
  message?: string;
  type?: ToastType;
  position?: ToastPosition | ToastCustomPosition;
  duration?: number;
  closable?: boolean;
  escapeValues?: boolean;
  maxVisible?: number;
  zIndex?: number;
  className?: string;
  fetchImpl?: typeof fetch;
  onClose?: (id: string) => void;
  onRender?: (info: { id: string; html: string; position: string; data: Record<string, unknown> }) => void;
}

export interface ToastHandle {
  id: string;
  html: string;
  position: string;
  close: () => void;
}

export interface RetryPolicy {
  attempts?: number;
  delay?: number;
  backoff?: number;
  retryOnStatuses?: readonly number[];
  retryWhen?: (error: unknown, attempt: number) => boolean;
  onRetry?: (error: unknown, attempt: number, waitMs: number) => void;
}

export interface ApiCacheConfig {
  store?: TtlCache<string, unknown>;
  ttl?: number;
  maxSize?: number;
  key?: string;
  methods?: readonly string[];
  enabled?: boolean;
}

export interface ApiErrorToastConfig extends Omit<ToastOptions, 'html' | 'data'> {
  html?: string | ((error: ApiError) => string);
  when?: (error: ApiError) => boolean;
  data?: Record<string, unknown>;
  mapError?: (error: ApiError) => Record<string, unknown>;
}

export interface ApiRequestOptions {
  baseUrl?: string;
  method?: string;
  headers?: Record<string, string> | (() => Record<string, string> | Promise<Record<string, string>>);
  params?: Record<string, unknown>;
  body?: unknown;
  timeoutMs?: number;
  signal?: AbortSignal;
  responseType?: 'json' | 'text' | 'blob' | 'bytes' | 'raw';
  retry?: number | RetryPolicy;
  cache?: boolean | TtlCache<string, unknown> | ApiCacheConfig;
  dedupe?: boolean;
  errorToast?: boolean | ApiErrorToastConfig;
  fetchImpl?: typeof fetch;
  credentials?: RequestCredentials;
  mode?: RequestMode;
  onRequest?: (ctx: { url: string; init: RequestInit }) => void | Promise<void>;
  onResponse?: (ctx: { url: string; response: Response; data: unknown; fromCache: boolean; durationMs: number }) => void;
  onError?: (error: ApiError) => void | Promise<void>;
}

export interface ApiResponse<T = unknown> {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  url: string;
  fromCache: boolean;
  durationMs: number;
}

export interface ApiClient {
  request<T = unknown>(url: string, options?: ApiRequestOptions): Promise<T>;
  requestWithMeta<T = unknown>(url: string, options?: ApiRequestOptions): Promise<ApiResponse<T>>;
  get<T = unknown>(url: string, options?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<T>;
  post<T = unknown>(url: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<T>;
  put<T = unknown>(url: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<T>;
  patch<T = unknown>(url: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<T>;
  delete<T = unknown>(url: string, options?: Omit<ApiRequestOptions, 'method'>): Promise<T>;
  clearCache(): void;
  invalidateCache(matcher: string | RegExp | ((key: string) => boolean)): number;
  readonly cache: TtlCache<string, unknown>;
}

export declare class ApiError extends Error {
  status: number;
  statusText: string;
  url: string;
  method: string;
  code: string;
  data: unknown;
  durationMs: number;
  causeError?: unknown;
  constructor(
    message: string,
    info?: {
      status?: number;
      statusText?: string;
      url?: string;
      method?: string;
      code?: string;
      data?: unknown;
      durationMs?: number;
      causeError?: unknown;
    }
  );
}

export interface UrlPatternMatch {
  matched: boolean;
  params: Record<string, string | undefined>;
  url: string;
}

export interface BroadcastHelper<T = unknown> {
  post(message: T): void;
  onMessage(handler: (message: T, event?: unknown) => void): () => void;
  close(): void;
}

export interface JwtVerifyResult<T = Record<string, unknown>> {
  valid: boolean;
  expired: boolean;
  reason?: string;
  header?: Record<string, unknown>;
  payload?: T;
}

export interface StorageBackend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
  readonly length: number;
  key(index: number): string | null;
}

export interface StorageHelper<T = unknown> {
  get<V = T>(key: string, fallback?: V): V | undefined;
  set<V = T>(key: string, value: V, ttlMs?: number): void;
  has(key: string): boolean;
  remove(key: string): void;
  clear(): void;
  keys(): string[];
}

export interface CookieSerializeOptions {
  maxAge?: number;
  expires?: Date;
  domain?: string;
  path?: string;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: 'Strict' | 'Lax' | 'None' | 'strict' | 'lax' | 'none';
}

export const VERSION: string;

// Array
export function chunk<T>(arr: readonly T[], size?: number): T[][];
export function compact<T>(arr: readonly (T | null | undefined | false | 0 | '')[]): T[];
export function concat<T>(arr: readonly T[], ...values: Array<T | readonly T[]>): T[];
export function difference<T>(arr: readonly T[], ...values: Array<readonly T[]>): T[];
export function differenceBy<T>(arr: readonly T[], values: readonly T[], iteratee?: Iteratee<T>): T[];
export function differenceWith<T>(arr: readonly T[], values: readonly T[], comparator?: Comparator<T>): T[];
export function drop<T>(arr: readonly T[], n?: number): T[];
export function dropRight<T>(arr: readonly T[], n?: number): T[];
export function dropWhile<T>(arr: readonly T[], predicate: Iteratee<T, boolean>): T[];
export function dropRightWhile<T>(arr: readonly T[], predicate: Iteratee<T, boolean>): T[];
export function fill<T>(arr: T[], value: T, start?: number, end?: number): T[];
export function findIndex<T>(arr: readonly T[], predicate: Iteratee<T, boolean>, fromIndex?: number): number;
export function findLastIndex<T>(arr: readonly T[], predicate: Iteratee<T, boolean>, fromIndex?: number): number;
export function head<T>(arr: readonly T[]): T | undefined;
export const first: typeof head;
export function flatten<T>(arr: ReadonlyArray<T | readonly T[]>): T[];
export function flattenDeep(arr: readonly unknown[]): unknown[];
export function flattenDepth(arr: readonly unknown[], depth?: number): unknown[];
export function fromPairs<V = unknown>(pairs: ReadonlyArray<readonly [PropertyKey, V]>): Record<string, V>;
export function indexOf<T>(arr: readonly T[], value: T, fromIndex?: number): number;
export function initial<T>(arr: readonly T[]): T[];
export function intersection<T>(...arrays: Array<readonly T[]>): T[];
export function intersectionBy<T>(arr: readonly T[], values: readonly T[], iteratee?: Iteratee<T>): T[];
export function intersectionWith<T>(arr: readonly T[], values: readonly T[], comparator?: Comparator<T>): T[];
export function join(arr: readonly unknown[], separator?: string): string;
export function last<T>(arr: readonly T[]): T | undefined;
export function lastIndexOf<T>(arr: readonly T[], value: T, fromIndex?: number): number;
export function nth<T>(arr: readonly T[], n?: number): T | undefined;
export function pull<T>(arr: T[], ...values: T[]): T[];
export function pullAll<T>(arr: T[], values?: readonly T[]): T[];
export function pullAt<T>(arr: T[], ...indexes: Array<number | readonly number[]>): T[];
export function remove<T>(arr: T[], predicate: Iteratee<T, boolean>): T[];
export function reverse<T>(arr: T[]): T[];
export function slice<T>(arr: readonly T[], start?: number, end?: number): T[];
export function sortedIndex<T>(arr: readonly T[], value: T): number;
export function sortedUniq<T>(arr: readonly T[]): T[];
export function tail<T>(arr: readonly T[]): T[];
export function take<T>(arr: readonly T[], n?: number): T[];
export function takeRight<T>(arr: readonly T[], n?: number): T[];
export function takeWhile<T>(arr: readonly T[], predicate: Iteratee<T, boolean>): T[];
export function takeRightWhile<T>(arr: readonly T[], predicate: Iteratee<T, boolean>): T[];
export function union<T>(...arrays: Array<readonly T[]>): T[];
export function unionBy<T>(...args: unknown[]): T[];
export function uniq<T>(arr: readonly T[]): T[];
export function uniqBy<T>(arr: readonly T[], iteratee?: Iteratee<T>): T[];
export function uniqWith<T>(arr: readonly T[], comparator?: Comparator<T>): T[];
export function unzip(arr: readonly unknown[][]): unknown[][];
export function without<T>(arr: readonly T[], ...values: T[]): T[];
export function xor<T>(...arrays: Array<readonly T[]>): T[];
export function xorBy<T>(...args: unknown[]): T[];
export function zip(...arrays: Array<readonly unknown[]>): unknown[][];
export function zipObject<V = unknown>(props?: readonly PropertyKey[], values?: readonly V[]): Record<string, V>;
export function toggle<T>(arr: readonly T[], item: T, by?: Iteratee<T>): T[];
export function move<T>(arr: readonly T[], fromIndex: number, toIndex: number): T[];
export function insertAt<T>(arr: readonly T[], index: number, ...items: T[]): T[];
export function removeAt<T>(arr: readonly T[], index: number): T[];
export function paginate<T>(arr: readonly T[], page?: number, pageSize?: number): PaginationResult<T>;
export function windowed<T>(arr: readonly T[], size?: number, step?: number): T[][];
export function binarySearch<T>(sortedArr: readonly T[], target: T, compare?: (a: T, b: T) => number): number;
export function setUnion<T>(...iterables: ReadonlyArray<Iterable<T>>): Set<T>;

// Collection
export function countBy<T>(collection: readonly T[] | Record<string, T>, iteratee?: Iteratee<T>): Record<string, number>;
export function forEach<T>(collection: T, iteratee?: (v: any, k: any, c: T) => unknown): T;
export const each: typeof forEach;
export function forEachRight<T>(collection: T, iteratee?: (v: any, k: any, c: T) => unknown): T;
export const eachRight: typeof forEachRight;
export function every<T>(collection: readonly T[] | Record<string, T>, predicate?: Iteratee<T, boolean>): boolean;
export function filter<T>(collection: readonly T[] | Record<string, T>, predicate?: Iteratee<T, boolean>): T[];
export function find<T>(collection: readonly T[] | Record<string, T>, predicate?: Iteratee<T, boolean>, fromIndex?: number): T | undefined;
export function findLast<T>(collection: readonly T[] | Record<string, T>, predicate?: Iteratee<T, boolean>, fromIndex?: number): T | undefined;
export function flatMap<T, R>(collection: readonly T[] | Record<string, T>, iteratee?: Iteratee<T, R | readonly R[]>): R[];
export function flatMapDeep<T>(collection: readonly T[] | Record<string, T>, iteratee?: Iteratee<T>): unknown[];
export function flatMapDepth<T>(collection: readonly T[] | Record<string, T>, iteratee?: Iteratee<T>, depth?: number): unknown[];
export function groupBy<T>(collection: readonly T[] | Record<string, T>, iteratee?: Iteratee<T>): Record<string, T[]>;
export function groupMap<T, K = unknown>(collection: readonly T[] | Record<string, T>, iteratee?: Iteratee<T, K>): Map<K, T[]>;
export function includes(collection: unknown, value: unknown, fromIndex?: number): boolean;
export function invokeMap(collection: readonly unknown[], path: string | ((...args: any[]) => unknown), ...args: unknown[]): unknown[];
export function keyBy<T>(collection: readonly T[] | Record<string, T>, iteratee?: Iteratee<T>): Record<string, T>;
export const indexBy: typeof keyBy;
export function map<T, R = T>(collection: readonly T[] | Record<string, T>, iteratee?: Iteratee<T, R>): R[];
export function orderBy<T>(collection: readonly T[] | Record<string, T>, iteratees?: Iteratee<T> | ReadonlyArray<Iteratee<T>>, orders?: Array<'asc' | 'desc' | boolean>): T[];
export function partition<T, U extends T>(collection: readonly T[] | Record<string, T>, predicate: (value: T, indexOrKey?: any, collection?: any) => value is U): [U[], Array<Exclude<T, U>>];
export function partition<T>(collection: readonly T[] | Record<string, T>, predicate: Iteratee<T, boolean>): [T[], T[]];
export function reduce<T, R = T>(collection: readonly T[] | Record<string, T>, iteratee: (acc: R, val: T, key: any, col: any) => R, accumulator?: R): R;
export function reduceRight<T, R = T>(collection: readonly T[] | Record<string, T>, iteratee: (acc: R, val: T, key: any, col: any) => R, accumulator?: R): R;
export function reject<T>(collection: readonly T[] | Record<string, T>, predicate: Iteratee<T, boolean>): T[];
export function sample<T>(collection: readonly T[] | Record<string, T>): T | undefined;
export function sampleSize<T>(collection: readonly T[] | Record<string, T>, n?: number): T[];
export function shuffle<T>(collection: readonly T[] | Record<string, T>): T[];
export function size(collection: unknown): number;
export function some<T>(collection: readonly T[] | Record<string, T>, predicate?: Iteratee<T, boolean>): boolean;
export function sortBy<T>(collection: readonly T[] | Record<string, T>, ...iteratees: Array<Iteratee<T> | ReadonlyArray<Iteratee<T>>>): T[];
export function pivot<T, R = T[]>(rows: readonly T[], rowKey: Iteratee<T>, colKey: Iteratee<T>, reducer?: (group: T[]) => R): Record<string, Record<string, R>>;

// Object
export function assign<T extends object>(target: T, ...sources: object[]): T;
export function assignIn<T extends object>(target: T, ...sources: object[]): T;
export const extend: typeof assignIn;
export function at(obj: unknown, ...paths: Array<Path | readonly Path[]>): unknown[];
export function defaults<T extends object>(target: T, ...sources: object[]): T;
export function defaultsDeep<T extends object>(target: T, ...sources: object[]): T;
export function toPairs<T = unknown>(obj: Record<string, T> | Map<unknown, T>): Array<[string, T]>;
export const entries: typeof toPairs;
export function toPairsIn<T = unknown>(obj: Record<string, T>): Array<[string, T]>;
export const entriesIn: typeof toPairsIn;
export function findKey<T extends object>(obj: T, predicate: Iteratee<T[keyof T], boolean>): string | undefined;
export function findLastKey<T extends object>(obj: T, predicate: Iteratee<T[keyof T], boolean>): string | undefined;
export function forIn<T extends object>(obj: T, iteratee: (val: any, key: string, obj: T) => unknown): T;
export function forOwn<T extends object>(obj: T, iteratee: (val: any, key: string, obj: T) => unknown): T;
export function functions(obj: unknown): string[];
export function functionsIn(obj: unknown): string[];
export function get<R = unknown>(obj: unknown, path: Path): R | undefined;
export function get<R>(obj: unknown, path: Path, defaultValue: R): R;
export function has(obj: unknown, path: Path): boolean;
export function hasIn(obj: unknown, path: Path): boolean;
export function invert(obj: Record<string, unknown>): Record<string, string>;
export function invertBy(obj: Record<string, unknown>, iteratee?: (v: unknown) => string): Record<string, string[]>;
export function keys(obj: unknown): string[];
export function keysIn(obj: unknown): string[];
export function mapKeys<T extends Record<string, unknown>>(obj: T, iteratee: (val: T[keyof T], key: string, obj: T) => PropertyKey): Record<string, T[keyof T]>;
export function mapValues<T extends Record<string, unknown>, R>(obj: T, iteratee: (val: T[keyof T], key: string, obj: T) => R): Record<keyof T, R>;
export function merge<T extends object>(target: T, ...sources: object[]): T;
export function mergeWith<T extends object>(target: T, ...args: unknown[]): T;
export function omit<T extends object, K extends keyof T>(obj: T, ...paths: Array<K | ReadonlyArray<K>>): Omit<T, K>;
export function omit<T extends object>(obj: T, ...paths: Array<Path | ReadonlyArray<Path>>): Partial<T>;
export function omitBy<T extends Record<string, unknown>>(obj: T, predicate?: (val: unknown, key: string) => boolean): Partial<T>;
export function pick<T extends object, K extends keyof T>(obj: T, ...paths: Array<K | Path | ReadonlyArray<K | Path>>): Pick<T, K>;
export function pickBy<T extends Record<string, unknown>>(obj: T, predicate?: (val: unknown, key: string) => boolean): Partial<T>;
export function result(obj: unknown, path: Path, defaultValue?: unknown): unknown;
export function set<T extends object>(obj: T, path: Path, value: unknown): T;
export function setWith<T extends object>(obj: T, path: Path, value: unknown, customizer?: (nsValue: unknown, key: string, obj: object) => unknown): T;
export function transform<T extends object, R = Record<string, unknown>>(obj: T, iteratee: (acc: R, val: any, key: any, obj: T) => unknown, accumulator?: R): R;
export function unset(obj: unknown, path: Path): boolean;
export function update<T extends object>(obj: T, path: Path, updater: ((val: any) => unknown) | unknown): T;
export function updateWith<T extends object>(obj: T, path: Path, updater: ((val: any) => unknown) | unknown, customizer?: (nsValue: unknown, key: string, obj: object) => unknown): T;
export function values<T = unknown>(obj: Record<string, T>): T[];
export function valuesIn<T = unknown>(obj: Record<string, T>): T[];
export function diff(a?: Record<string, unknown>, b?: Record<string, unknown>): DiffResult;
export function prune<T>(value: T, options?: { removeEmptyStrings?: boolean; removeEmptyContainers?: boolean }): T | undefined;
export function flattenObject(obj: Record<string, unknown>, prefix?: string, separator?: string): Record<string, unknown>;
export function unflattenObject(obj: Record<string, unknown>): Record<string, unknown>;
export function freezeDeep<T>(obj: T): Readonly<T>;
export function produce<T>(base: T, recipe: (draft: T) => void | T): T;
export function redact<T>(value: T, keys?: ReadonlyArray<string | RegExp> | ((key: string) => boolean), placeholder?: string): T;
export function sortKeys<T>(value: T): T;
export function renameKeys<T extends Record<string, unknown>>(obj: T, keyMap: Record<string, string>): Record<string, unknown>;

// String
export function camelCase(str?: string): string;
export function capitalize(str?: string): string;
export function deburr(str?: string): string;
export function endsWith(str?: string, target?: string, position?: number): boolean;
export function escape(str?: string): string;
export function escapeRegExp(str?: string): string;
export function kebabCase(str?: string): string;
export function lowerCase(str?: string): string;
export function lowerFirst(str?: string): string;
export function pad(str?: string, length?: number, chars?: string): string;
export function padEnd(str?: string, length?: number, chars?: string): string;
export function padStart(str?: string, length?: number, chars?: string): string;
export function repeat(str?: string, n?: number): string;
export function replace(str: string, pattern: string | RegExp, replacement: string): string;
export function snakeCase(str?: string): string;
export function split(str: string, separator: string | RegExp, limit?: number): string[];
export function startCase(str?: string): string;
export function startsWith(str?: string, target?: string, position?: number): boolean;
export function toLower(str?: string): string;
export function toUpper(str?: string): string;
export function trim(str?: string, chars?: string): string;
export function trimEnd(str?: string, chars?: string): string;
export function trimStart(str?: string, chars?: string): string;
export function truncate(str?: string, options?: { length?: number; omission?: string; separator?: string | RegExp }): string;
export function unescape(str?: string): string;
export function upperCase(str?: string): string;
export function upperFirst(str?: string): string;
export function words(str?: string, pattern?: RegExp): string[];
export function slugify(str?: string, separator?: string): string;
export function mask(str?: string, options?: { start?: number; end?: number; char?: string }): string;
export function truncateWords(str?: string, maxWords?: number, omission?: string): string;
export function stripHtml(str?: string): string;
export function formatBytes(bytes: number, decimals?: number): string;
export function interpolate(template?: string, data?: Record<string, unknown>, fallback?: string): string;
export function fuzzyMatch(query?: string, target?: string): FuzzyMatchResult;
export function stripAnsi(str?: string): string;
export function toCsv(rows: ReadonlyArray<Record<string, unknown>>, options?: CsvOptions): string;
export function parseCsv(csv?: string, options?: CsvOptions): Array<Record<string, string>>;
export function graphemes(str?: string, locale?: string): string[];
export function segmentWords(str?: string, locale?: string): string[];
export function formatList(items: Iterable<unknown>, options?: { locale?: string; style?: 'long' | 'short' | 'narrow'; type?: 'conjunction' | 'disjunction' | 'unit' }): string;
export function pluralize(count: number, singular: string, plural?: string, options?: { includeCount?: boolean; locale?: string }): string;
export function maskEmail(email?: string, visibleChars?: number): string;

// Lang
export function castArray<T>(value?: T | T[]): T[];
export function clone<T>(value: T): T;
export function cloneWith<T>(value: T, customizer?: (value: T) => unknown): T;
export function cloneDeep<T>(value: T): T;
export function cloneDeepWith<T>(value: T, customizer?: (value: unknown) => unknown): T;
export function conformsTo(obj: Record<string, unknown>, source: Record<string, (val: unknown) => boolean>): boolean;
export function eq(a: unknown, b: unknown): boolean;
export function gt(a: number | string, b: number | string): boolean;
export function gte(a: number | string, b: number | string): boolean;
export function lt(a: number | string, b: number | string): boolean;
export function lte(a: number | string, b: number | string): boolean;
export function isArguments(v: unknown): boolean;
export function isArray(v: unknown): v is unknown[];
export function isArrayBuffer(v: unknown): v is ArrayBuffer;
export function isArrayLike(v: unknown): boolean;
export function isArrayLikeObject(v: unknown): boolean;
export function isBoolean(v: unknown): v is boolean;
export function isDate(v: unknown): v is Date;
export function isDefined<T>(v: T): v is NonNullable<T>;
export function isElement(v: unknown): boolean;
export function isEmpty(v: unknown): boolean;
export function isEqual(a: unknown, b: unknown): boolean;
export function isEqualWith(a: unknown, b: unknown, customizer?: (a: unknown, b: unknown) => boolean | undefined): boolean;
export function isError(v: unknown): v is Error;
export function isFinite(v: unknown): v is number;
export function isFunction(v: unknown): v is (...args: any[]) => any;
export function isInteger(v: unknown): v is number;
export function isLength(v: unknown): boolean;
export function isMap(v: unknown): v is Map<unknown, unknown>;
export function isMatch(obj: unknown, src: unknown): boolean;
export function isMatchWith(obj: unknown, src: unknown, customizer?: (...args: any[]) => boolean | undefined): boolean;
export function isNaN(v: unknown): boolean;
export function isNative(v: unknown): boolean;
export function isNil(v: unknown): v is null | undefined;
export function isNonEmpty(v: unknown): boolean;
export function isNull(v: unknown): v is null;
export function isNumber(v: unknown): v is number;
export function isObject(v: unknown): v is object;
export function isObjectLike(v: unknown): boolean;
export function isPlainObject(v: unknown): v is Record<string, unknown>;
export function isRegExp(v: unknown): v is RegExp;
export function isSafeInteger(v: unknown): v is number;
export function isSet(v: unknown): v is Set<unknown>;
export function isString(v: unknown): v is string;
export function isSymbol(v: unknown): v is symbol;
export function isTypedArray(v: unknown): boolean;
export function isUndefined(v: unknown): v is undefined;
export function isWeakMap(v: unknown): v is WeakMap<object, unknown>;
export function isWeakSet(v: unknown): v is WeakSet<object>;
export function safeJsonParse<T = unknown>(str: string, fallback?: T): T;
export function toArray(v: unknown): unknown[];
export function toFinite(v: unknown): number;
export function toInteger(v: unknown): number;
export function toLength(v: unknown): number;
export function toNumber(v: unknown): number;
export function toPlainObject(v: unknown): Record<string, unknown>;
export function toSafeInteger(v: unknown): number;
export function toString(v: unknown): string;

// Function
export function after<T extends (...args: any[]) => any>(n: number, fn: T): T;
export function ary<T extends (...args: any[]) => any>(fn: T, n?: number): (...args: any[]) => ReturnType<T>;
export function before<T extends (...args: any[]) => any>(n: number, fn: T): T;
export function bind<T extends (...args: any[]) => any>(fn: T, thisArg: unknown, ...partials: unknown[]): (...args: any[]) => ReturnType<T>;
export function curry(fn: (...args: any[]) => any, arity?: number): (...args: any[]) => any;
export function curryRight(fn: (...args: any[]) => any, arity?: number): (...args: any[]) => any;
export function debounce<T extends (...args: any[]) => any>(fn: T, wait?: number, options?: DebounceOptions): DebouncedFunction<T>;
export function defer(fn: (...args: any[]) => void, ...args: unknown[]): ReturnType<typeof setTimeout>;
export function delay(fn: (...args: any[]) => void, wait: number, ...args: unknown[]): ReturnType<typeof setTimeout>;
export function flip<T extends (...args: any[]) => any>(fn: T): (...args: any[]) => ReturnType<T>;
export function memoize<T extends (...args: any[]) => any>(fn: T, options?: MemoizeOptions<T> | ((...args: Parameters<T>) => unknown)): MemoizedFunction<T>;
export function negate<T extends (...args: any[]) => boolean>(predicate: T): T;
export function once<T extends (...args: any[]) => any>(fn: T): T;
export function overArgs(fn: (...args: any[]) => any, ...transforms: Array<((v: any) => any) | ReadonlyArray<(v: any) => any>>): (...args: any[]) => any;
export function partial(fn: (...args: any[]) => any, ...partials: unknown[]): (...args: any[]) => any;
export function partialRight(fn: (...args: any[]) => any, ...partials: unknown[]): (...args: any[]) => any;
export function rearg(fn: (...args: any[]) => any, ...indexes: Array<number | readonly number[]>): (...args: any[]) => any;
export function rest(fn: (...args: any[]) => any, start?: number): (...args: any[]) => any;
export function spread(fn: (...args: any[]) => any): (args: readonly unknown[]) => any;
export function throttle<T extends (...args: any[]) => any>(fn: T, wait?: number, options?: Pick<DebounceOptions, 'leading' | 'trailing'>): DebouncedFunction<T>;
export function unary<T extends (...args: any[]) => any>(fn: T): (arg: Parameters<T>[0]) => ReturnType<T>;
export function wrap<T, R>(value: T, wrapper: (val: T, ...args: any[]) => R): (...args: any[]) => R;
export function rateLimit<T extends (...args: any[]) => any>(fn: T, options?: { limit?: number; interval?: number }): (...args: Parameters<T>) => Promise<Awaited<ReturnType<T>>>;

// Async
export function sleep(ms: number): Promise<void>;
export function timeout<T>(promise: Promise<T>, ms: number, message?: string): Promise<T>;
export function retry<T>(fn: (attempt: number) => Promise<T> | T, options?: RetryOptions): Promise<T>;
export function pMap<T, R>(items: Iterable<T>, mapper: (item: T, index: number, array: T[]) => Promise<R> | R, options?: { concurrency?: number }): Promise<R[]>;
export function debounceAsync<T extends (...args: any[]) => Promise<any>>(fn: T, wait?: number): (...args: Parameters<T>) => Promise<Awaited<ReturnType<T>>>;
export function throttleAsync<T extends (...args: any[]) => Promise<any>>(fn: T, wait?: number): (...args: Parameters<T>) => Promise<Awaited<ReturnType<T>>>;
export function tryCatch<T>(fnOrPromise: Promise<T> | ((...args: any[]) => Promise<T> | T), ...args: unknown[]): Promise<[Error, undefined] | [null, T]>;
export function poll<T>(fn: (attempt: number) => Promise<T> | T, until: (result: T) => boolean, options?: PollOptions): Promise<T>;
export function pFilter<T>(items: Iterable<T>, predicate: (item: T, index: number, array: T[]) => Promise<boolean> | boolean, options?: { concurrency?: number }): Promise<T[]>;
export function createQueue(options?: { concurrency?: number }): AsyncQueue;
export function circuitBreaker<T extends (...args: any[]) => Promise<any>>(fn: T, options?: CircuitBreakerOptions): ((...args: Parameters<T>) => Promise<Awaited<ReturnType<T>>>) & { getState: () => 'CLOSED' | 'OPEN' | 'HALF_OPEN'; reset: () => void };
export function batchAsync<K, V>(batchFn: (keys: K[]) => Promise<V[] | Map<K, V>>, options?: { wait?: number; maxBatchSize?: number }): (key: K) => Promise<V>;
export function singleFlight<K, V>(fn: (key: K) => Promise<V>): (key: K) => Promise<V>;
export function withTimeoutSignal(timeoutMs: number, externalSignal?: AbortSignal): AbortSignal;
export function withResolvers<T = void>(): Deferred<T>;
export function pSettled<T, R>(items: Iterable<T>, mapper: (item: T, index: number, array: T[]) => Promise<R> | R, options?: { concurrency?: number }): Promise<SettledSummary<R>>;
export function measureAsync<T>(fn: () => Promise<T> | T): Promise<{ result: T; durationMs: number }>;

// Math, Number, Date
export function add(a: number, b: number): number;
export function subtract(a: number, b: number): number;
export function multiply(a: number, b: number): number;
export function divide(a: number, b: number): number;
export function ceil(n: number, precision?: number): number;
export function floor(n: number, precision?: number): number;
export function round(n: number, precision?: number): number;
export function sum(arr: readonly number[]): number;
export function sumBy<T>(arr: readonly T[], iteratee?: Iteratee<T, number>): number;
export function mean(arr: readonly number[]): number;
export function meanBy<T>(arr: readonly T[], iteratee?: Iteratee<T, number>): number;
export function max<T>(arr: readonly T[]): T | undefined;
export function maxBy<T>(arr: readonly T[], iteratee?: Iteratee<T>): T | undefined;
export function min<T>(arr: readonly T[]): T | undefined;
export function minBy<T>(arr: readonly T[], iteratee?: Iteratee<T>): T | undefined;
export function median(arr: readonly number[]): number;
export function percent(part: number, total: number, decimals?: number): number;
export function clamp(number: number, lower: number, upper?: number): number;
export function inRange(number: number, start: number, end?: number): boolean;
export function random(lower?: number | boolean, upper?: number, floating?: boolean): number;
export function randomInt(min: number, max: number): number;
export function formatCurrency(amount: number, currency?: string, locale?: string, options?: Intl.NumberFormatOptions): string;
export function formatNumber(value: number, locale?: string, options?: Intl.NumberFormatOptions): string;
export function now(): number;
export function formatDuration(ms: number): string;
export function relativeTime(date: Date | number | string, baseDate?: Date | number | string, locale?: string): string;

// Util & Seq
export function attempt<T>(fn: (...args: any[]) => T, ...args: unknown[]): T | Error;
export function cond(pairs: ReadonlyArray<readonly [Iteratee<any, boolean>, (...args: any[]) => any]>): (...args: any[]) => any;
export function conforms(source: Record<string, (val: unknown) => boolean>): (obj: Record<string, unknown>) => boolean;
export function constant<T>(value: T): () => T;
export function defaultTo<T>(value: T | null | undefined, defaultValue: T): T;
export function flow(...funcs: Array<((...args: any[]) => any) | ReadonlyArray<(...args: any[]) => any>>): (...args: any[]) => any;
export function flowRight(...funcs: Array<((...args: any[]) => any) | ReadonlyArray<(...args: any[]) => any>>): (...args: any[]) => any;
export function identity<T>(value: T): T;
export function iteratee<T>(value: Iteratee<T>): (obj: T) => unknown;
export function matches(source: Record<string, unknown>): (obj: unknown) => boolean;
export function matchesProperty(path: Path, srcValue: unknown): (obj: unknown) => boolean;
export function method(path: Path, ...args: unknown[]): (obj: unknown) => unknown;
export function methodOf(obj: unknown, ...args: unknown[]): (path: Path) => unknown;
export function noop(): void;
export function nthArg(n?: number): (...args: any[]) => unknown;
export function over(...iteratees: Array<Iteratee<any> | ReadonlyArray<Iteratee<any>>>): (...args: any[]) => unknown[];
export function overEvery(...predicates: Array<Iteratee<any, boolean> | ReadonlyArray<Iteratee<any, boolean>>>): (...args: any[]) => boolean;
export function overSome(...predicates: Array<Iteratee<any, boolean> | ReadonlyArray<Iteratee<any, boolean>>>): (...args: any[]) => boolean;
export function property(path: Path): (obj: unknown) => unknown;
export function propertyOf(obj: unknown): (path: Path) => unknown;
export function range(start: number, end?: number, step?: number): number[];
export function rangeRight(start: number, end?: number, step?: number): number[];
export function stubArray(): unknown[];
export function stubFalse(): false;
export function stubObject(): Record<string, never>;
export function stubString(): '';
export function stubTrue(): true;
export function times<R>(n: number, iteratee?: (index: number) => R): R[];
export function toPath(path: Path): Array<string | symbol>;
export function uniqueId(prefix?: string): string;
export function invariant(condition: unknown, message?: string | (() => string)): asserts condition;
export function assertNever(value: never, message?: string): never;
export function parseQuery(input?: string): Record<string, string | string[]>;
export function buildQuery(params?: Record<string, unknown>): string;
export function createEmitter<Events extends Record<string, unknown[]> = Record<string, any[]>>(): Emitter<Events>;
export function uuid(): string;
export function coalesce<T = unknown>(...values: Array<T | (() => T) | null | undefined>): T | undefined;
export function sha256(input: string | Uint8Array | ArrayBuffer): Promise<string>;
export function parseJwt<T = Record<string, unknown>>(token: string): JwtParts<T> | null;
export function isValidUrl(input: string, protocols?: readonly string[]): boolean;
export function createCache<K = string, V = unknown>(options?: { ttl?: number; maxSize?: number }): TtlCache<K, V>;
export function stopwatch(): Stopwatch;
export function ensureError(value: unknown): Error;

// Media, Image & Base64
export function toBase64(input: string | Uint8Array | ArrayBuffer): string;
export function fromBase64(base64: string): Uint8Array;
export function base64UrlEncode(input: string | Uint8Array | ArrayBuffer): string;
export function base64UrlDecode(str: string): string;
export function detectImageFormat(input: Uint8Array | ArrayBuffer | string): ImageFormat | null;
export function isImage(input: Uint8Array | ArrayBuffer | string, allowedFormats?: readonly ImageFormat[]): boolean;
export function isHeic(input: Uint8Array | ArrayBuffer | string): boolean;
export function getImageDimensions(input: Uint8Array | ArrayBuffer | string): ImageDimensions | null;
export function toDataUrl(input: Uint8Array | ArrayBuffer | string, mimeType?: string): string;
export function parseDataUrl(dataUrl: string): ParsedDataUrl | null;
export function imageToBase64(fileOrBlob: Blob, includePrefix?: boolean): Promise<string>;
export function base64ToBlob(base64OrDataUrl: string, mimeType?: string): Blob;
export function convertImage(input: Blob | Uint8Array | ArrayBuffer | string, options?: ConvertImageOptions): Promise<Blob | string>;
export function heicToJpg(input: Blob | Uint8Array | ArrayBuffer | string, options?: HeicToJpgOptions): Promise<Blob | string>;

// Crypto (Web Crypto)
export function hmacSha256(data: string | Uint8Array | ArrayBuffer, secret: string | Uint8Array, encoding?: HmacEncoding): Promise<string>;
export function verifyHmac(data: string | Uint8Array | ArrayBuffer, signature: string, secret: string | Uint8Array, encoding?: HmacEncoding): Promise<boolean>;
export function encryptText(plaintext: string, password: string): Promise<string>;
export function decryptText(token: string, password: string): Promise<string>;
export function hashObject(value: unknown): Promise<string>;
export function randomToken(length?: number, alphabet?: string): string;
export function verifyJwt<T = Record<string, unknown>>(token: string, secret: string | Uint8Array, options?: { checkExpiry?: boolean; clockToleranceSec?: number }): Promise<JwtVerifyResult<T>>;

// Streams & Compression
export function streamToBytes(stream: ReadableStream<Uint8Array>): Promise<Uint8Array>;
export function streamToText(stream: ReadableStream<Uint8Array | string>): Promise<string>;
export function compressText(input: string | Uint8Array | ArrayBuffer, options?: { format?: CompressionEncoding; output?: 'base64' | 'bytes' }): Promise<string | Uint8Array>;
export function decompressText(input: string | Uint8Array | ArrayBuffer, options?: { format?: CompressionEncoding }): Promise<string>;
export function streamLines(stream: ReadableStream<Uint8Array | string>): AsyncGenerator<string, void, unknown>;

// Web, API Client & HTML Toast
export function renderHtmlTemplate(template: string, data?: Record<string, unknown>, options?: { escapeValues?: boolean; fallback?: string }): string;
export function showToast(options?: ToastOptions): Promise<ToastHandle>;
export function dismissToast(id: string): boolean;
export function clearToasts(position?: ToastPosition): number;
export function apiRequest<T = unknown>(url: string, options?: ApiRequestOptions): Promise<T>;
export function fetchJson<T = unknown>(url: string, options?: ApiRequestOptions): Promise<T>;
export function createApiClient(defaults?: ApiRequestOptions & { cacheTtl?: number; cacheMaxSize?: number }): ApiClient;
export function matchUrlPattern(pattern: string, url: string): UrlPatternMatch;
export function copyText(text: string): Promise<boolean>;
export function readClipboard(): Promise<string | null>;
export function createBroadcast<T = unknown>(channelName: string): BroadcastHelper<T>;
export function createStorage<T = unknown>(namespace?: string, options?: { storage?: 'local' | 'session' | StorageBackend; defaultTtlMs?: number }): StorageHelper<T>;
export function downloadFile(data: Blob | Uint8Array | ArrayBuffer | string, filename: string, mimeType?: string): boolean;
export function formToObject(source: FormData | { elements?: unknown } | Iterable<readonly [string, unknown]>, options?: { coerce?: boolean }): Record<string, unknown>;
export function objectToFormData(obj: Record<string, unknown>, form?: FormData, prefix?: string): FormData;
export function parseCookies(cookieHeader?: string): Record<string, string>;
export function serializeCookie(name: string, value: string, options?: CookieSerializeOptions): string;

export function pipe<A>(value: A): A;
export function pipe<A, B>(value: A, fn1: (a: A) => B): B;
export function pipe<A, B, C>(value: A, fn1: (a: A) => B, fn2: (b: B) => C): C;
export function pipe<A, B, C, D>(value: A, fn1: (a: A) => B, fn2: (b: B) => C, fn3: (c: C) => D): D;
export function pipe<A, B, C, D, E>(value: A, fn1: (a: A) => B, fn2: (b: B) => C, fn3: (c: C) => D, fn4: (d: D) => E): E;
export function pipe<A, B, C, D, E, F>(value: A, fn1: (a: A) => B, fn2: (b: B) => C, fn3: (c: C) => D, fn4: (d: D) => E, fn5: (e: E) => F): F;
export function pipe<A, B, C, D, E, F, G>(value: A, fn1: (a: A) => B, fn2: (b: B) => C, fn3: (c: C) => D, fn4: (d: D) => E, fn5: (e: E) => F, fn6: (f: F) => G): G;
export function pipe(value: unknown, ...fns: Array<(v: any) => any>): unknown;
export function tap<T>(value: T, interceptor: (value: T) => void): T;
export function thru<T, R>(value: T, interceptor: (value: T) => R): R;
export function chain<T>(value: T): {
  tap(fn: (v: T) => void): ReturnType<typeof chain<T>>;
  thru<R>(fn: (v: T) => R): ReturnType<typeof chain<R>>;
  map<R>(fn: (item: any, idx: number) => R): ReturnType<typeof chain<R[]>>;
  filter(fn: (item: any, idx: number) => boolean): ReturnType<typeof chain<T>>;
  value(): T;
  valueOf(): T;
  toJSON(): T;
};
export function createSignal<T>(initial: T): Signal<T>;

import type * as FastToolkitModule from './index.js';
export type FastToolkit = Omit<typeof FastToolkitModule, 'default'>;
declare const ft: FastToolkit;
export default ft;
