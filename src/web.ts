/** Zero-dependency modern Web, Toast Notification & Resilient API Client utilities (Node 18+ & Browsers). */

import { baseGet, isPlainObject, isSafeKey } from './internal/helpers.ts';
import { retry, withTimeoutSignal } from './async.ts';
import { createCache, type TtlCache } from './util.ts';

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

/** Rich structured Error thrown on HTTP failures, timeouts, or network errors in `apiRequest` / `fetchJson`. */
export class ApiError extends Error {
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
    info: {
      status?: number;
      statusText?: string;
      url?: string;
      method?: string;
      code?: string;
      data?: unknown;
      durationMs?: number;
      causeError?: unknown;
    } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = info.status ?? 0;
    this.statusText = info.statusText ?? '';
    this.url = info.url ?? '';
    this.method = info.method ?? 'GET';
    this.code = info.code ?? (info.status ? `HTTP_${info.status}` : 'NETWORK_ERROR');
    this.data = info.data;
    this.durationMs = info.durationMs ?? 0;
    this.causeError = info.causeError;
  }
}

const WEB_HTML_ESC_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const WEB_RAW_TPL_RE = /\{\{\{\s*([^}]+?)\s*\}\}\}/g;
const WEB_ESC_TPL_RE = /\{\{\s*([^}]+?)\s*\}\}/g;
const WEB_SCRIPT_TAG_RE = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;
const WEB_DEFAULT_RETRY_STATUSES = new Set([408, 425, 429, 500, 502, 503, 504]);

let WEB_TOAST_SEQ = 0;
const WEB_ACTIVE_TOASTS = new Map<string, { el?: any; timer?: ReturnType<typeof setTimeout>; onClose?: (id: string) => void }>();
const WEB_HTML_CACHE = new Map<string, string>();
const WEB_GLOBAL_INFLIGHT = new Map<string, Promise<unknown>>();

const webEscapeHtml = (val: string): string =>
  val.replace(/[&<>"']/g, (ch) => WEB_HTML_ESC_MAP[ch] ?? ch);

const webFormatTemplateVal = (val: unknown): string => {
  if (val == null) return '';
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val);
    } catch {
      return String(val);
    }
  }
  return String(val);
};

/**
 * Renders any HTML file/template string with dynamic JSON values (`{{key}}`, `{{error.status}}`).
 * Escapes interpolated JSON values by default to prevent XSS and strips `<script>` tags from templates.
 */
export function renderHtmlTemplate(
  template: string,
  data: Record<string, unknown> = {},
  { escapeValues = true, fallback = '' }: { escapeValues?: boolean; fallback?: string } = {}
): string {
  const safeTpl = String(template ?? '').replace(WEB_SCRIPT_TAG_RE, '');
  const resolveVal = (path: string, raw: boolean): string => {
    const val = baseGet(data, path.trim(), undefined);
    if (val === undefined || val === null) return fallback;
    const str = webFormatTemplateVal(val);
    return !raw && escapeValues ? webEscapeHtml(str) : str;
  };
  return safeTpl
    .replace(WEB_RAW_TPL_RE, (_, path) => resolveVal(path, true))
    .replace(WEB_ESC_TPL_RE, (_, path) => resolveVal(path, false));
}

function getToastPositionStyles(pos: ToastPosition | ToastCustomPosition): { key: string; cssText: string } {
  if (typeof pos !== 'string') {
    const css = [
      'position:fixed',
      'display:flex',
      'flex-direction:column',
      'gap:10px',
      'pointer-events:none',
      pos.top ? `top:${pos.top}` : '',
      pos.right ? `right:${pos.right}` : '',
      pos.bottom ? `bottom:${pos.bottom}` : '',
      pos.left ? `left:${pos.left}` : '',
      pos.transform ? `transform:${pos.transform}` : '',
    ]
      .filter(Boolean)
      .join(';');
    return { key: `custom:${css}`, cssText: css };
  }
  const map: Record<ToastPosition, string> = {
    'top-right': 'position:fixed;top:16px;right:16px;display:flex;flex-direction:column;gap:10px;align-items:flex-end;pointer-events:none;',
    'top-left': 'position:fixed;top:16px;left:16px;display:flex;flex-direction:column;gap:10px;align-items:flex-start;pointer-events:none;',
    'top-center': 'position:fixed;top:16px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;gap:10px;align-items:center;pointer-events:none;',
    'bottom-right': 'position:fixed;bottom:16px;right:16px;display:flex;flex-direction:column-reverse;gap:10px;align-items:flex-end;pointer-events:none;',
    'bottom-left': 'position:fixed;bottom:16px;left:16px;display:flex;flex-direction:column-reverse;gap:10px;align-items:flex-start;pointer-events:none;',
    'bottom-center': 'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column-reverse;gap:10px;align-items:center;pointer-events:none;',
  };
  return { key: pos, cssText: map[pos] || map['top-right'] };
}

function buildDefaultToastHtml(options: ToastOptions, data: Record<string, unknown>): string {
  const type = options.type ?? 'info';
  const accents: Record<ToastType, { border: string; badge: string; label: string }> = {
    error: { border: '#ef4444', badge: '#991b1b', label: 'ERROR' },
    success: { border: '#22c55e', badge: '#166534', label: 'OK' },
    warning: { border: '#f59e0b', badge: '#92400e', label: 'WARN' },
    info: { border: '#3b82f6', badge: '#1e40af', label: 'INFO' },
  };
  const a = accents[type] || accents.info;
  const title = webEscapeHtml(String(options.title ?? data.title ?? a.label));
  const msg = webEscapeHtml(String(options.message ?? data.message ?? ''));
  const statusTag = data.status ? `<span style="font-size:11px;opacity:.85;margin-left:6px;">#${webEscapeHtml(String(data.status))}</span>` : '';
  const closeBtn =
    options.closable !== false
      ? `<button type="button" data-ft-toast-close aria-label="Close" style="background:none;border:none;color:#cbd5e1;cursor:pointer;font-size:16px;line-height:1;padding:0 0 0 10px;">&times;</button>`
      : '';
  return `<div style="min-width:260px;max-width:420px;background:#0f172a;color:#f8fafc;border:1px solid ${a.border};border-left:4px solid ${a.border};border-radius:8px;padding:12px 14px;box-shadow:0 10px 25px rgba(0,0,0,.35);font-family:system-ui,-apple-system,sans-serif;font-size:13px;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;pointer-events:auto;"><div style="flex:1;min-width:0;"><div style="display:flex;align-items:center;font-weight:700;margin-bottom:4px;"><span style="background:${a.badge};color:#fff;font-size:10px;padding:2px 6px;border-radius:4px;margin-right:8px;">${a.label}</span><span>${title}</span>${statusTag}</div>${msg ? `<div style="color:#cbd5e1;word-break:break-word;line-height:1.4;">${msg}</div>` : ''}</div>${closeBtn}</div>`;
}

/** Dismisses an active toast notification by ID. */
export function dismissToast(id: string): boolean {
  const entry = WEB_ACTIVE_TOASTS.get(id);
  if (!entry) return false;
  WEB_ACTIVE_TOASTS.delete(id);
  if (entry.timer) clearTimeout(entry.timer);
  if (entry.el && typeof entry.el.remove === 'function') {
    const container = entry.el.parentNode;
    entry.el.remove();
    if (container && container.childNodes && container.childNodes.length === 0 && typeof container.remove === 'function') {
      container.remove();
    }
  }
  if (entry.onClose) entry.onClose(id);
  return true;
}

/** Clears all active toasts globally, or only within a specific screen position. */
export function clearToasts(position?: ToastPosition): number {
  let cleared = 0;
  for (const [id, entry] of Array.from(WEB_ACTIVE_TOASTS.entries())) {
    if (position && entry.el?.parentNode?.getAttribute?.('data-ft-toast-pos') !== position) continue;
    if (dismissToast(id)) cleared++;
  }
  return cleared;
}

/**
 * Displays a customizable HTML/JSON toast notification at any screen position in browsers
 * (with safe Node/SSR rendering support). Supports passing an inline HTML template (`html`),
 * an external HTML file URL (`htmlUrl`), dynamic `data` JSON interpolation (`{{key}}`),
 * and `[data-ft-toast-close]` auto-binding.
 */
export async function showToast(options: ToastOptions = {}): Promise<ToastHandle> {
  const id = `ft-toast-${++WEB_TOAST_SEQ}`;
  const data = options.data ?? {};
  const position = options.position ?? 'top-right';
  const posMeta = getToastPositionStyles(position);
  const duration = options.duration ?? 4500;
  const doFetch = options.fetchImpl ?? globalThis.fetch;

  let templateHtml = options.html;
  if (!templateHtml && options.htmlUrl) {
    const cached = WEB_HTML_CACHE.get(options.htmlUrl);
    if (cached !== undefined) {
      templateHtml = cached;
    } else if (typeof doFetch === 'function') {
      const res = await doFetch(options.htmlUrl);
      if (!res.ok) throw new Error(`Failed to load toast HTML template from ${options.htmlUrl} (${res.status})`);
      templateHtml = await res.text();
      WEB_HTML_CACHE.set(options.htmlUrl, templateHtml);
    }
  }

  const renderedHtml = templateHtml
    ? renderHtmlTemplate(templateHtml, data, { escapeValues: options.escapeValues ?? true })
    : buildDefaultToastHtml(options, data);

  const gDoc = (globalThis as { document?: any }).document;
  if (gDoc && gDoc.body) {
    let container = gDoc.querySelector?.(`[data-ft-toast-pos="${posMeta.key}"]`);
    if (!container) {
      container = gDoc.createElement('div');
      container.setAttribute('data-ft-toast-pos', posMeta.key);
      container.style.cssText = `${posMeta.cssText}z-index:${options.zIndex ?? 99999};`;
      gDoc.body.appendChild(container);
    }

    const maxVis = Math.max(1, options.maxVisible ?? 5);
    while (container.childNodes.length >= maxVis && container.firstChild) {
      const oldestId = container.firstChild.getAttribute?.('data-ft-toast-id');
      if (oldestId) dismissToast(oldestId);
      else container.firstChild.remove();
    }

    const wrapper = gDoc.createElement('div');
    wrapper.setAttribute('data-ft-toast-id', id);
    if (options.className) wrapper.className = options.className;
    wrapper.style.pointerEvents = 'auto';
    wrapper.innerHTML = renderedHtml;

    const closeNodes = wrapper.querySelectorAll?.('[data-ft-toast-close]') ?? [];
    for (let i = 0; i < closeNodes.length; i++) {
      closeNodes[i].addEventListener?.('click', () => dismissToast(id));
    }

    container.appendChild(wrapper);
    const timer = duration > 0 ? setTimeout(() => dismissToast(id), duration) : undefined;
    WEB_ACTIVE_TOASTS.set(id, { el: wrapper, timer, onClose: options.onClose });
  } else {
    WEB_ACTIVE_TOASTS.set(id, { onClose: options.onClose });
  }

  if (options.onRender) {
    options.onRender({ id, html: renderedHtml, position: posMeta.key, data });
  }

  return {
    id,
    html: renderedHtml,
    position: posMeta.key,
    close: () => {
      dismissToast(id);
    },
  };
}

function buildRequestUrl(rawUrl: string, baseUrl?: string, params?: Record<string, unknown>): string {
  const combined =
    baseUrl && !/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(rawUrl)
      ? `${baseUrl.replace(/\/+$/, '')}/${rawUrl.replace(/^\/+/, '')}`
      : rawUrl;
  if (!params || !Object.keys(params).length) return combined;
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v)) {
      for (const item of v) if (item != null) sp.append(k, String(item));
    } else {
      sp.append(k, String(v));
    }
  }
  const qs = sp.toString();
  if (!qs) return combined;
  return `${combined}${combined.includes('?') ? '&' : '?'}${qs}`;
}

function headersToObject(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((v, k) => {
    out[k.toLowerCase()] = v;
  });
  return out;
}

async function parseApiResponseBody(res: Response, responseType?: ApiRequestOptions['responseType']): Promise<unknown> {
  if (responseType === 'raw') return res;
  if (res.status === 204 || res.status === 205) return undefined;
  if (responseType === 'bytes') return new Uint8Array(await res.arrayBuffer());
  if (responseType === 'blob') return res.blob();
  if (responseType === 'text') return res.text();

  const text = await res.text();
  if (!text) return undefined;
  const ct = res.headers.get('content-type') || '';
  if (responseType === 'json' || ct.includes('application/json') || ct.includes('+json')) {
    try {
      return JSON.parse(text);
    } catch (err) {
      if (responseType === 'json') throw err;
    }
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function triggerErrorToast(err: ApiError, cfg: boolean | ApiErrorToastConfig): Promise<void> {
  const opt: ApiErrorToastConfig = typeof cfg === 'object' ? cfg : {};
  if (opt.when && !opt.when(err)) return;
  const mapped = opt.mapError ? opt.mapError(err) : {};
  const data: Record<string, unknown> = {
    status: err.status,
    statusText: err.statusText,
    message: err.message,
    code: err.code,
    url: err.url,
    method: err.method,
    durationMs: err.durationMs,
    timestamp: new Date().toISOString(),
    response: err.data,
    ...(opt.data ?? {}),
    ...mapped,
  };
  const html = typeof opt.html === 'function' ? opt.html(err) : opt.html;
  await showToast({
    ...opt,
    type: opt.type ?? 'error',
    title: opt.title ?? (err.status ? `API Error (${err.status})` : 'Request Failed'),
    message: opt.message ?? err.message,
    html,
    data,
  });
}

function normalizeRetryPolicy(retryOpt?: number | RetryPolicy): RetryPolicy | null {
  if (retryOpt === undefined || retryOpt === 0 || retryOpt === 1) return null;
  if (typeof retryOpt === 'number') return { attempts: retryOpt };
  if ((retryOpt.attempts ?? 1) <= 1 && !retryOpt.retryWhen) return null;
  return retryOpt;
}

function resolveCacheConfig(
  cacheOpt: ApiRequestOptions['cache'],
  method: string,
  url: string
): { store: TtlCache<string, unknown>; key: string; ttl?: number } | null {
  if (!cacheOpt) return null;
  const upperMethod = method.toUpperCase();
  if (typeof cacheOpt === 'boolean') {
    if (upperMethod !== 'GET' && upperMethod !== 'HEAD') return null;
    return { store: createCache<string, unknown>({ maxSize: 200 }), key: `${upperMethod}:${url}` };
  }
  if ('get' in cacheOpt && typeof cacheOpt.get === 'function' && 'set' in cacheOpt) {
    if (upperMethod !== 'GET' && upperMethod !== 'HEAD') return null;
    return { store: cacheOpt as TtlCache<string, unknown>, key: `${upperMethod}:${url}` };
  }
  const cfg = cacheOpt as ApiCacheConfig;
  if (cfg.enabled === false) return null;
  const allowed = (cfg.methods ?? ['GET', 'HEAD']).map((m) => m.toUpperCase());
  if (!allowed.includes(upperMethod)) return null;
  const store = cfg.store ?? createCache<string, unknown>({ ttl: cfg.ttl, maxSize: cfg.maxSize ?? 200 });
  return { store, key: cfg.key ?? `${upperMethod}:${url}`, ttl: cfg.ttl };
}

function executeApiRequest<T>(
  url: string,
  options: ApiRequestOptions = {},
  inflightMap: Map<string, Promise<unknown>> = WEB_GLOBAL_INFLIGHT
): Promise<ApiResponse<T>> {
  const method = (options.method ?? 'GET').toUpperCase();
  const fullUrl = buildRequestUrl(url, options.baseUrl, options.params);
  const startedAt = performance.now();
  const doFetch = options.fetchImpl ?? globalThis.fetch;
  if (typeof doFetch !== 'function') {
    return Promise.reject(
      new ApiError('Fetch API is unavailable in this environment', { url: fullUrl, method, code: 'NO_FETCH' })
    );
  }

  const cacheCfg = resolveCacheConfig(options.cache, method, fullUrl);
  if (cacheCfg) {
    const cached = cacheCfg.store.get(cacheCfg.key) as ApiResponse<T> | undefined;
    if (cached) {
      const hit: ApiResponse<T> = { ...cached, fromCache: true, durationMs: 0 };
      if (options.onResponse) {
        options.onResponse({
          url: fullUrl,
          response: new Response(null, { status: hit.status, statusText: hit.statusText }),
          data: hit.data,
          fromCache: true,
          durationMs: 0,
        });
      }
      return Promise.resolve(hit);
    }
  }

  const useDedupe = options.dedupe ?? (method === 'GET' || method === 'HEAD');
  const dedupeKey = `${method}:${fullUrl}`;
  if (useDedupe && inflightMap.has(dedupeKey)) {
    return inflightMap.get(dedupeKey) as Promise<ApiResponse<T>>;
  }

  const runPromise = (async (): Promise<ApiResponse<T>> => {
    try {
      const resolvedHeaders: Record<string, string> =
        typeof options.headers === 'function' ? await options.headers() : { ...(options.headers ?? {}) };

      let bodyPayload: BodyInit | undefined;
      if (options.body !== undefined && options.body !== null) {
        if (isPlainObject(options.body) || Array.isArray(options.body)) {
          bodyPayload = JSON.stringify(options.body);
          const hasContentType = Object.keys(resolvedHeaders).some((k) => k.toLowerCase() === 'content-type');
          if (!hasContentType) resolvedHeaders['Content-Type'] = 'application/json';
        } else {
          bodyPayload = options.body as BodyInit;
        }
      }

      const init: RequestInit = {
        method,
        headers: resolvedHeaders,
        body: method === 'GET' || method === 'HEAD' ? undefined : bodyPayload,
        credentials: options.credentials,
        mode: options.mode,
      };

      if (options.onRequest) await options.onRequest({ url: fullUrl, init });

      const runOnce = async (): Promise<ApiResponse<T>> => {
        const timeoutMs = options.timeoutMs ?? 15000;
        const signal = timeoutMs > 0 ? withTimeoutSignal(timeoutMs, options.signal) : options.signal;
        let res: Response;
        try {
          res = await doFetch(fullUrl, { ...init, signal });
        } catch (err) {
          const isTimeout =
            (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) ||
            Boolean(options.signal?.aborted);
          throw new ApiError(err instanceof Error ? err.message : String(err), {
            url: fullUrl,
            method,
            code: isTimeout ? 'TIMEOUT_OR_ABORT' : 'NETWORK_ERROR',
            durationMs: Number((performance.now() - startedAt).toFixed(2)),
            causeError: err,
          });
        }

        const parsedData = await parseApiResponseBody(res, options.responseType);
        const durationMs = Number((performance.now() - startedAt).toFixed(2));
        if (!res.ok) {
          const msgFromBody =
            isPlainObject(parsedData) && typeof parsedData.message === 'string'
              ? parsedData.message
              : typeof parsedData === 'string' && parsedData
              ? parsedData
              : `Request failed with status ${res.status}${res.statusText ? ` ${res.statusText}` : ''}`;
          throw new ApiError(msgFromBody, {
            status: res.status,
            statusText: res.statusText,
            url: fullUrl,
            method,
            data: parsedData,
            durationMs,
          });
        }

        const wrapped: ApiResponse<T> = {
          data: parsedData as T,
          status: res.status,
          statusText: res.statusText,
          headers: headersToObject(res.headers),
          url: res.url || fullUrl,
          fromCache: false,
          durationMs,
        };
        if (options.onResponse) {
          options.onResponse({ url: fullUrl, response: res, data: parsedData, fromCache: false, durationMs });
        }
        return wrapped;
      };

      const retryPolicy = normalizeRetryPolicy(options.retry);
      const shouldRetryAttempt = (err: unknown, attempt: number): boolean => {
        if (!retryPolicy) return false;
        if (retryPolicy.retryWhen) return retryPolicy.retryWhen(err, attempt);
        if (err instanceof ApiError) {
          if (err.code === 'NETWORK_ERROR') return true;
          const retryStatuses = new Set(retryPolicy.retryOnStatuses ?? Array.from(WEB_DEFAULT_RETRY_STATUSES));
          return retryStatuses.has(err.status);
        }
        return true;
      };

      let response: ApiResponse<T>;
      if (!retryPolicy) {
        response = await runOnce();
      } else {
        const maxAttempts = Math.max(1, retryPolicy.attempts ?? 3);
        const baseDelay = retryPolicy.delay ?? 250;
        const backoff = retryPolicy.backoff ?? 2;
        let lastErr: unknown;
        let resolvedResp: ApiResponse<T> | undefined;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          try {
            resolvedResp = await runOnce();
            break;
          } catch (err) {
            lastErr = err;
            if (attempt >= maxAttempts || !shouldRetryAttempt(err, attempt)) throw err;
            const waitMs = baseDelay * backoff ** (attempt - 1);
            if (retryPolicy.onRetry) retryPolicy.onRetry(err, attempt, waitMs);
            if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
          }
        }
        if (resolvedResp === undefined) throw lastErr;
        response = resolvedResp;
      }

      if (cacheCfg) {
        cacheCfg.store.set(cacheCfg.key, response, cacheCfg.ttl);
      }
      return response;
    } catch (err) {
      const apiErr =
        err instanceof ApiError
          ? err
          : new ApiError(err instanceof Error ? err.message : String(err), { url: fullUrl, method, causeError: err });
      if (options.onError) await options.onError(apiErr);
      if (options.errorToast) await triggerErrorToast(apiErr, options.errorToast);
      throw apiErr;
    } finally {
      if (useDedupe) inflightMap.delete(dedupeKey);
    }
  })();

  if (useDedupe) inflightMap.set(dedupeKey, runPromise);
  return runPromise;
}

/**
 * Resilient API request helper with built-in timeout, exponential retry, LRU/TTL caching,
 * in-flight deduplication, and automatic customizable HTML error toast rendering.
 */
export async function apiRequest<T = unknown>(url: string, options: ApiRequestOptions = {}): Promise<T> {
  const res = await executeApiRequest<T>(url, options);
  return res.data;
}

/** Clean `fetch()` JSON helper with timeout, retry, query params, and typed `ApiError` throwing. */
export async function fetchJson<T = unknown>(url: string, options: ApiRequestOptions = {}): Promise<T> {
  const res = await executeApiRequest<T>(url, { responseType: 'json', ...options });
  return res.data;
}

/**
 * Creates a reusable configured API client (`get`, `post`, `put`, `patch`, `delete`, `clearCache`, `invalidateCache`)
 * with shared `baseUrl`, auth headers, persistent TTL cache, smart retries, and automatic HTML toast error handling.
 */
export function createApiClient(
  defaults: ApiRequestOptions & { cacheTtl?: number; cacheMaxSize?: number } = {}
): ApiClient {
  const store =
    typeof defaults.cache === 'object' && defaults.cache !== null && 'get' in defaults.cache
      ? (defaults.cache as TtlCache<string, unknown>)
      : createCache<string, unknown>({ ttl: defaults.cacheTtl ?? 30000, maxSize: defaults.cacheMaxSize ?? 250 });
  const cacheIndexKeys = new Set<string>();
  const inflightMap = new Map<string, Promise<unknown>>();

  const trackedStore: TtlCache<string, unknown> = {
    get: (k) => store.get(k),
    set: (k, v, ttl) => {
      cacheIndexKeys.add(k);
      store.set(k, v, ttl);
    },
    has: (k) => store.has(k),
    delete: (k) => {
      cacheIndexKeys.delete(k);
      return store.delete(k);
    },
    clear: () => {
      cacheIndexKeys.clear();
      store.clear();
    },
    get size() {
      return store.size;
    },
  };

  const mergeOptions = (perCall: ApiRequestOptions = {}): ApiRequestOptions => {
    const defH = defaults.headers;
    const callH = perCall.headers;
    const mergedHeaders: ApiRequestOptions['headers'] =
      typeof defH === 'function' || typeof callH === 'function'
        ? async () => ({
            ...(typeof defH === 'function' ? await defH() : defH ?? {}),
            ...(typeof callH === 'function' ? await callH() : callH ?? {}),
          })
        : { ...(defH ?? {}), ...(callH ?? {}) };

    const cacheOpt =
      perCall.cache === false
        ? false
        : perCall.cache && typeof perCall.cache === 'object' && !('get' in perCall.cache)
        ? { store: trackedStore, ...(perCall.cache as ApiCacheConfig) }
        : perCall.cache === true
        ? { store: trackedStore, ttl: defaults.cacheTtl }
        : defaults.cache === false
        ? false
        : { store: trackedStore, ttl: defaults.cacheTtl };

    const mergedToast =
      perCall.errorToast === false
        ? false
        : typeof perCall.errorToast === 'object' && typeof defaults.errorToast === 'object'
        ? { ...defaults.errorToast, ...perCall.errorToast }
        : perCall.errorToast ?? defaults.errorToast;

    return {
      ...defaults,
      ...perCall,
      headers: mergedHeaders,
      cache: cacheOpt,
      errorToast: mergedToast,
    };
  };

  const requestWithMeta = <T = unknown>(url: string, options: ApiRequestOptions = {}): Promise<ApiResponse<T>> =>
    executeApiRequest<T>(url, mergeOptions(options), inflightMap);

  const request = async <T = unknown>(url: string, options: ApiRequestOptions = {}): Promise<T> => {
    const res = await requestWithMeta<T>(url, options);
    return res.data;
  };

  return {
    request,
    requestWithMeta,
    get: <T = unknown>(url: string, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}) =>
      request<T>(url, { ...options, method: 'GET' }),
    post: <T = unknown>(url: string, body?: unknown, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}) =>
      request<T>(url, { ...options, method: 'POST', body }),
    put: <T = unknown>(url: string, body?: unknown, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}) =>
      request<T>(url, { ...options, method: 'PUT', body }),
    patch: <T = unknown>(url: string, body?: unknown, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}) =>
      request<T>(url, { ...options, method: 'PATCH', body }),
    delete: <T = unknown>(url: string, options: Omit<ApiRequestOptions, 'method'> = {}) =>
      request<T>(url, { ...options, method: 'DELETE' }),
    clearCache: () => trackedStore.clear(),
    invalidateCache: (matcher: string | RegExp | ((key: string) => boolean)): number => {
      let count = 0;
      const matchFn =
        typeof matcher === 'function'
          ? matcher
          : matcher instanceof RegExp
          ? (k: string) => matcher.test(k)
          : (k: string) => k.includes(matcher);
      for (const k of Array.from(cacheIndexKeys)) {
        if (matchFn(k) && trackedStore.delete(k)) count++;
      }
      return count;
    },
    get cache() {
      return trackedStore;
    },
  };
}

export interface UrlPatternMatch {
  matched: boolean;
  params: Record<string, string | undefined>;
  url: string;
}

/** Matches a URL/pathname against a route pattern (`/users/:id`) using native `URLPattern` with regex fallback. */
export function matchUrlPattern(pattern: string, url: string): UrlPatternMatch {
  const cleanUrl = String(url ?? '');
  const UP = (globalThis as { URLPattern?: new (init: { pathname: string } | string) => { exec: (u: string, base?: string) => any } }).URLPattern;
  if (typeof UP === 'function') {
    try {
      const isFull = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(pattern);
      const matcher = new UP(isFull ? pattern : { pathname: pattern });
      const res = matcher.exec(cleanUrl, 'http://localhost');
      if (!res) return { matched: false, params: {}, url: cleanUrl };
      return { matched: true, params: { ...(res.pathname?.groups ?? {}) }, url: cleanUrl };
    } catch {
      // Fallback below if malformed pattern
    }
  }

  let pathname = cleanUrl;
  try {
    if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(cleanUrl)) pathname = new URL(cleanUrl).pathname;
    else pathname = cleanUrl.split(/[?#]/)[0];
  } catch {
    pathname = cleanUrl.split(/[?#]/)[0];
  }

  const paramNames: string[] = [];
  const regexSrc = pattern
    .replace(/([.+?^=!:${}()|[\]/\\])/g, (m) => (m === ':' || m === '*' ? m : `\\${m}`))
    .replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, (_, name) => {
      paramNames.push(name);
      return '([^/]+)';
    })
    .replace(/\*/g, () => {
      paramNames.push('wildcard');
      return '(.*)';
    });

  const match = new RegExp(`^${regexSrc}$`).exec(pathname);
  if (!match) return { matched: false, params: {}, url: cleanUrl };
  const params: Record<string, string | undefined> = {};
  for (let i = 0; i < paramNames.length; i++) params[paramNames[i]] = match[i + 1];
  return { matched: true, params, url: cleanUrl };
}

/** Safely copies text to the system clipboard in browsers without throwing on denied permissions. */
export async function copyText(text: string): Promise<boolean> {
  const val = String(text ?? '');
  const nav = (globalThis as { navigator?: { clipboard?: { writeText?: (s: string) => Promise<void> } } }).navigator;
  if (nav?.clipboard?.writeText) {
    try {
      await nav.clipboard.writeText(val);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  const doc = (globalThis as { document?: any }).document;
  if (doc?.body && typeof doc.execCommand === 'function') {
    const ta = doc.createElement('textarea');
    ta.value = val;
    ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;';
    doc.body.appendChild(ta);
    ta.select();
    try {
      return Boolean(doc.execCommand('copy'));
    } catch {
      return false;
    } finally {
      ta.remove();
    }
  }
  return false;
}

/** Safely reads text from the browser clipboard, returning `null` if unavailable or permission is denied. */
export async function readClipboard(): Promise<string | null> {
  const nav = (globalThis as { navigator?: { clipboard?: { readText?: () => Promise<string> } } }).navigator;
  if (!nav?.clipboard?.readText) return null;
  try {
    return await nav.clipboard.readText();
  } catch {
    return null;
  }
}

export interface BroadcastHelper<T = unknown> {
  post(message: T): void;
  onMessage(handler: (message: T, event?: unknown) => void): () => void;
  close(): void;
}

/** Creates a typed cross-tab event channel over native `BroadcastChannel` with safe fallback. */
export function createBroadcast<T = unknown>(channelName: string): BroadcastHelper<T> {
  const BC = (globalThis as { BroadcastChannel?: new (name: string) => any }).BroadcastChannel;
  const channel = typeof BC === 'function' ? new BC(channelName) : null;
  return {
    post(message: T) {
      channel?.postMessage(message);
    },
    onMessage(handler: (message: T, event?: unknown) => void) {
      if (!channel) return () => {};
      const listener = (ev: { data: T }) => handler(ev.data, ev);
      channel.addEventListener('message', listener);
      return () => channel.removeEventListener('message', listener);
    },
    close() {
      channel?.close();
    },
  };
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

/** Creates an SSR-safe, namespaced, TTL-aware JSON wrapper over `localStorage` / `sessionStorage` with automatic in-memory fallback. */
export function createStorage<T = unknown>(
  namespace = 'ft',
  { storage = 'local', defaultTtlMs }: { storage?: 'local' | 'session' | StorageBackend; defaultTtlMs?: number } = {}
): StorageHelper<T> {
  const mem = new Map<string, string>();
  const memBackend: StorageBackend = {
    getItem: (k) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
    clear: () => mem.clear(),
    get length() {
      return mem.size;
    },
    key: (idx) => Array.from(mem.keys())[idx] ?? null,
  };

  let backend: StorageBackend = memBackend;
  if (typeof storage === 'object' && storage !== null) {
    backend = storage;
  } else {
    try {
      const g = globalThis as { localStorage?: StorageBackend; sessionStorage?: StorageBackend };
      const picked = storage === 'session' ? g.sessionStorage : g.localStorage;
      if (picked) {
        const probe = '__ft_probe__';
        picked.setItem(probe, '1');
        picked.removeItem(probe);
        backend = picked;
      }
    } catch {
      backend = memBackend;
    }
  }

  const prefix = namespace ? `${namespace}:` : '';
  const fullKey = (k: string) => `${prefix}${k}`;

  const readRecord = <V = T>(key: string): { hit: boolean; value?: V } => {
    try {
      const raw = backend.getItem(fullKey(key));
      if (raw === null) return { hit: false };
      const parsed = JSON.parse(raw) as { v: V; exp?: number | null };
      if (parsed && typeof parsed === 'object' && 'v' in parsed) {
        if (parsed.exp != null && Date.now() >= parsed.exp) {
          backend.removeItem(fullKey(key));
          return { hit: false };
        }
        return { hit: true, value: parsed.v };
      }
      return { hit: true, value: parsed as unknown as V };
    } catch {
      return { hit: false };
    }
  };

  return {
    get<V = T>(key: string, fallback?: V): V | undefined {
      const rec = readRecord<V>(key);
      return rec.hit ? rec.value : fallback;
    },
    set<V = T>(key: string, value: V, ttlMs = defaultTtlMs): void {
      const exp = ttlMs != null ? Date.now() + Math.max(0, ttlMs) : null;
      const payload = JSON.stringify({ v: value, exp });
      try {
        backend.setItem(fullKey(key), payload);
      } catch {
        memBackend.setItem(fullKey(key), payload);
      }
    },
    has: (key: string) => readRecord(key).hit,
    remove(key: string): void {
      backend.removeItem(fullKey(key));
    },
    keys(): string[] {
      const out: string[] = [];
      for (let i = 0; i < backend.length; i++) {
        const k = backend.key(i);
        if (k && (!prefix || k.startsWith(prefix))) {
          const shortKey = prefix ? k.slice(prefix.length) : k;
          if (readRecord(shortKey).hit) out.push(shortKey);
        }
      }
      return out;
    },
    clear(): void {
      const owned = this.keys();
      for (let i = 0; i < owned.length; i++) backend.removeItem(fullKey(owned[i]));
    },
  };
}

/** Triggers a clean client-side file download in Browsers (`Blob`, `Uint8Array`, JSON/CSV/text); returns `false` in Node/SSR. */
export function downloadFile(
  data: Blob | Uint8Array | ArrayBuffer | string,
  filename: string,
  mimeType?: string
): boolean {
  const doc = (globalThis as { document?: any }).document;
  if (!doc?.body || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof Blob === 'undefined') {
    return false;
  }
  const lower = String(filename ?? '').toLowerCase();
  const inferredMime =
    mimeType ??
    (lower.endsWith('.json')
      ? 'application/json;charset=utf-8'
      : lower.endsWith('.csv')
      ? 'text/csv;charset=utf-8'
      : lower.endsWith('.svg')
      ? 'image/svg+xml'
      : typeof data === 'string'
      ? 'text/plain;charset=utf-8'
      : 'application/octet-stream');

  let blob: Blob;
  if (data instanceof Blob) {
    blob = data;
  } else if (data instanceof Uint8Array) {
    const ab = new ArrayBuffer(data.byteLength);
    new Uint8Array(ab).set(data);
    blob = new Blob([ab], { type: inferredMime });
  } else {
    blob = new Blob([data], { type: inferredMime });
  }

  const url = URL.createObjectURL(blob);
  const link = doc.createElement('a');
  link.href = url;
  link.download = filename || 'download';
  link.style.display = 'none';
  doc.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

function coerceFormScalar(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  if (val === 'true') return true;
  if (val === 'false') return false;
  if (val === 'null') return null;
  if (val !== '' && !Number.isNaN(Number(val)) && /^-?\d+(?:\.\d+)?$/.test(val.trim())) {
    return Number(val);
  }
  return val;
}

/** Serializes a `FormData`, `<form>` element, or `[key, value]` entries into a nested object (prototype-pollution safe). */
export function formToObject(
  source: FormData | { elements?: unknown } | Iterable<readonly [string, unknown]>,
  { coerce = false }: { coerce?: boolean } = {}
): Record<string, unknown> {
  const entries: Iterable<readonly [string, unknown]> =
    typeof FormData !== 'undefined' && source instanceof FormData
      ? (source as unknown as Iterable<readonly [string, unknown]>)
      : typeof (source as { nodeName?: string })?.nodeName === 'string' && typeof FormData !== 'undefined'
      ? (new FormData(source as HTMLFormElement) as unknown as Iterable<readonly [string, unknown]>)
      : (source as Iterable<readonly [string, unknown]>);

  const out: Record<string, unknown> = {};
  for (const [rawKey, rawVal] of entries || []) {
    const isExplicitArray = rawKey.endsWith('[]');
    const cleanKey = isExplicitArray ? rawKey.slice(0, -2) : rawKey;
    const parts = cleanKey.split('.').filter(Boolean);
    if (!parts.length || parts.some((p) => !isSafeKey(p))) continue;

    const val = coerce ? coerceFormScalar(rawVal) : rawVal;
    let cur: Record<string, unknown> = out;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = parts[i];
      if (!isPlainObject(cur[k])) cur[k] = {};
      cur = cur[k] as Record<string, unknown>;
    }
    const leaf = parts[parts.length - 1];
    if (isExplicitArray) {
      if (!Array.isArray(cur[leaf])) cur[leaf] = [];
      (cur[leaf] as unknown[]).push(val);
    } else if (leaf in cur) {
      if (Array.isArray(cur[leaf])) (cur[leaf] as unknown[]).push(val);
      else cur[leaf] = [cur[leaf], val];
    } else {
      cur[leaf] = val;
    }
  }
  return out;
}

/** Encodes a plain/nested object (`Blob`, `File`, arrays, scalars) into a standard `FormData` payload. */
export function objectToFormData(obj: Record<string, unknown>, form?: FormData, prefix = ''): FormData {
  const fd = form ?? new FormData();
  if (!obj || typeof obj !== 'object') return fd;
  for (const [key, val] of Object.entries(obj)) {
    if (!isSafeKey(key) || val === undefined) continue;
    const fieldKey = prefix ? `${prefix}.${key}` : key;
    if (val === null) {
      fd.append(fieldKey, '');
    } else if (typeof Blob !== 'undefined' && val instanceof Blob) {
      fd.append(fieldKey, val);
    } else if (Array.isArray(val)) {
      for (let i = 0; i < val.length; i++) {
        const item = val[i];
        if (item === undefined) continue;
        if (typeof Blob !== 'undefined' && item instanceof Blob) fd.append(`${fieldKey}[]`, item);
        else if (isPlainObject(item)) objectToFormData(item, fd, `${fieldKey}[${i}]`);
        else fd.append(`${fieldKey}[]`, item === null ? '' : String(item));
      }
    } else if (val instanceof Date) {
      fd.append(fieldKey, val.toISOString());
    } else if (isPlainObject(val)) {
      objectToFormData(val, fd, fieldKey);
    } else {
      fd.append(fieldKey, String(val));
    }
  }
  return fd;
}

/** Parses an HTTP `Cookie` header string into a key-value map safely without throwing on malformed encodings. */
export function parseCookies(cookieHeader = ''): Record<string, string> {
  const out: Record<string, string> = {};
  const raw = String(cookieHeader ?? '');
  if (!raw.trim()) return out;
  const parts = raw.split(';');
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i].trim();
    if (!part) continue;
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    if (!isSafeKey(key)) continue;
    let val = part.slice(eq + 1).trim();
    if (val.startsWith('"') && val.endsWith('"') && val.length >= 2) val = val.slice(1, -1);
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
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

/** Serializes an HTTP `Set-Cookie` header string with `HttpOnly`, `Secure`, `SameSite`, and `Max-Age` flags. */
export function serializeCookie(name: string, value: string, options: CookieSerializeOptions = {}): string {
  const parts = [`${encodeURIComponent(name)}=${encodeURIComponent(value)}`];
  if (options.maxAge !== undefined) parts.push(`Max-Age=${Math.trunc(options.maxAge)}`);
  if (options.domain) parts.push(`Domain=${options.domain}`);
  if (options.path) parts.push(`Path=${options.path}`);
  if (options.expires instanceof Date) parts.push(`Expires=${options.expires.toUTCString()}`);
  if (options.httpOnly) parts.push('HttpOnly');
  if (options.secure) parts.push('Secure');
  if (options.sameSite) {
    const norm = options.sameSite.charAt(0).toUpperCase() + options.sameSite.slice(1).toLowerCase();
    parts.push(`SameSite=${norm}`);
  }
  return parts.join('; ');
}
