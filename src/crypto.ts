/** Zero-dependency modern Web Crypto utilities (`HMAC-SHA256`, `AES-GCM`, canonical hashing, CSPRNG tokens). */

export type HmacEncoding = 'hex' | 'base64' | 'base64url';

const CRYPTO_URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';

const cryptoEncodeBytes = (input: string | Uint8Array | ArrayBuffer): Uint8Array<ArrayBuffer> => {
  const raw =
    typeof input === 'string'
      ? new TextEncoder().encode(input)
      : input instanceof ArrayBuffer
      ? new Uint8Array(input)
      : input;
  const ab = new ArrayBuffer(raw.byteLength);
  const view = new Uint8Array(ab);
  view.set(raw);
  return view;
};

const cryptoToHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

const cryptoFromHex = (hex: string): Uint8Array<ArrayBuffer> | null => {
  const clean = hex.trim();
  if (clean.length % 2 !== 0 || /[^0-9a-fA-F]/.test(clean)) return null;
  const ab = new ArrayBuffer(clean.length / 2);
  const out = new Uint8Array(ab);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
};

const cryptoToB64 = (bytes: Uint8Array): string => {
  const g = globalThis as { Buffer?: { from: (b: Uint8Array) => { toString: (e: string) => string } } };
  if (g.Buffer) return g.Buffer.from(bytes).toString('base64');
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
};

const cryptoFromB64 = (b64: string): Uint8Array<ArrayBuffer> => {
  const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm + '='.repeat((4 - (norm.length % 4)) % 4);
  const g = globalThis as { Buffer?: { from: (s: string, e: string) => Uint8Array } };
  const raw = g.Buffer
    ? g.Buffer.from(pad, 'base64')
    : Uint8Array.from(atob(pad), (ch) => ch.charCodeAt(0));
  const ab = new ArrayBuffer(raw.byteLength);
  const view = new Uint8Array(ab);
  view.set(raw);
  return view;
};

const cryptoToB64Url = (bytes: Uint8Array): string =>
  cryptoToB64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const formatSigBytes = (bytes: Uint8Array, encoding: HmacEncoding): string => {
  if (encoding === 'base64') return cryptoToB64(bytes);
  if (encoding === 'base64url') return cryptoToB64Url(bytes);
  return cryptoToHex(bytes);
};

const decodeSigBytes = (sig: string, encoding: HmacEncoding): Uint8Array<ArrayBuffer> | null => {
  try {
    if (encoding === 'hex') return cryptoFromHex(sig);
    return cryptoFromB64(sig);
  } catch {
    return null;
  }
};

function requireSubtle(): SubtleCrypto {
  const c = globalThis.crypto;
  if (!c?.subtle) throw new Error('Web Crypto subtle API is unavailable in this environment');
  return c.subtle;
}

async function importHmacKey(secret: string | Uint8Array, usage: KeyUsage): Promise<CryptoKey> {
  return requireSubtle().importKey(
    'raw',
    cryptoEncodeBytes(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage]
  );
}

/** Signs `data` with HMAC-SHA256 using native Web Crypto across Node 18+ and Browsers. */
export async function hmacSha256(
  data: string | Uint8Array | ArrayBuffer,
  secret: string | Uint8Array,
  encoding: HmacEncoding = 'hex'
): Promise<string> {
  const key = await importHmacKey(secret, 'sign');
  const sig = await requireSubtle().sign('HMAC', key, cryptoEncodeBytes(data));
  return formatSigBytes(new Uint8Array(sig), encoding);
}

/** Constant-time HMAC-SHA256 verification using native `crypto.subtle.verify`. */
export async function verifyHmac(
  data: string | Uint8Array | ArrayBuffer,
  signature: string,
  secret: string | Uint8Array,
  encoding: HmacEncoding = 'hex'
): Promise<boolean> {
  const sigBytes = decodeSigBytes(String(signature ?? ''), encoding);
  if (!sigBytes) return false;
  const key = await importHmacKey(secret, 'verify');
  return requireSubtle().verify('HMAC', key, sigBytes, cryptoEncodeBytes(data));
}

async function deriveAesGcmKey(password: string, salt: Uint8Array<ArrayBuffer>, usage: KeyUsage): Promise<CryptoKey> {
  const subtle = requireSubtle();
  const baseKey = await subtle.importKey('raw', cryptoEncodeBytes(password), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage]
  );
}

/** Encrypts UTF-8 text using Web Crypto AES-256-GCM + PBKDF2 key derivation (`v1.<salt>.<iv>.<cipher>`). */
export async function encryptText(plaintext: string, password: string): Promise<string> {
  const c = globalThis.crypto;
  if (!c?.subtle || !c.getRandomValues) throw new Error('Web Crypto API is unavailable');
  const salt = new Uint8Array(new ArrayBuffer(16));
  const iv = new Uint8Array(new ArrayBuffer(12));
  c.getRandomValues(salt);
  c.getRandomValues(iv);
  const key = await deriveAesGcmKey(password, salt, 'encrypt');
  const cipher = await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, cryptoEncodeBytes(plaintext));
  return `v1.${cryptoToB64Url(salt)}.${cryptoToB64Url(iv)}.${cryptoToB64Url(new Uint8Array(cipher))}`;
}

/** Decrypts a token produced by `encryptText(plaintext, password)`. */
export async function decryptText(token: string, password: string): Promise<string> {
  const parts = String(token ?? '').split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Invalid encrypted token format');
  }
  const salt = cryptoFromB64(parts[1]);
  const iv = cryptoFromB64(parts[2]);
  const cipher = cryptoFromB64(parts[3]);
  const key = await deriveAesGcmKey(password, salt, 'decrypt');
  const plain = await requireSubtle().decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return new TextDecoder().decode(plain);
}

function canonicalSerialize(value: unknown, seen = new WeakSet<object>()): string {
  if (value === null) return 'null';
  const t = typeof value;
  if (t === 'string') return JSON.stringify(value);
  if (t === 'number' || t === 'boolean') return Object.is(value, -0) ? '0' : String(value);
  if (t === 'undefined') return '"__undefined__"';
  if (t === 'bigint') return `"${String(value)}n"`;
  if (value instanceof Date) return `"Date:${value.toISOString()}"`;
  if (value instanceof RegExp) return `"RegExp:${String(value)}"`;
  if (t === 'object') {
    if (seen.has(value as object)) return '"__circular__"';
    seen.add(value as object);
    if (Array.isArray(value)) {
      return `[${value.map((item) => canonicalSerialize(item, seen)).join(',')}]`;
    }
    if (value instanceof Set) {
      const items = Array.from(value, (v) => canonicalSerialize(v, seen)).sort();
      return `Set[${items.join(',')}]`;
    }
    if (value instanceof Map) {
      const entries = Array.from(value.entries())
        .map(([k, v]) => `${canonicalSerialize(k, seen)}:${canonicalSerialize(v, seen)}`)
        .sort();
      return `Map{${entries.join(',')}}`;
    }
    const keys = Object.keys(value as Record<string, unknown>).sort();
    const pairs = keys.map((k) => `${JSON.stringify(k)}:${canonicalSerialize((value as Record<string, unknown>)[k], seen)}`);
    return `{${pairs.join(',')}}`;
  }
  return JSON.stringify(String(value));
}

/** Computes a deterministic key-order-independent SHA-256 hex digest for any JavaScript value or object. */
export async function hashObject(value: unknown): Promise<string> {
  const canonical = canonicalSerialize(value);
  const hashBuffer = await requireSubtle().digest('SHA-256', cryptoEncodeBytes(canonical));
  return cryptoToHex(new Uint8Array(hashBuffer));
}

/** Generates a cryptographically secure URL-safe random token (`crypto.getRandomValues`). */
export function randomToken(length = 21, alphabet = CRYPTO_URL_ALPHABET): string {
  const len = Math.max(1, Math.trunc(length));
  const chars = alphabet || CRYPTO_URL_ALPHABET;
  const c = globalThis.crypto;
  if (!c?.getRandomValues) {
    throw new Error('crypto.getRandomValues is unavailable in this environment');
  }
  const maxValid = 256 - (256 % chars.length);
  const buf = new Uint8Array(len * 2);
  let out = '';
  while (out.length < len) {
    c.getRandomValues(buf);
    for (let i = 0; i < buf.length && out.length < len; i++) {
      if (buf[i] < maxValid) out += chars[buf[i] % chars.length];
    }
  }
  return out;
}

export interface JwtVerifyResult<T = Record<string, unknown>> {
  valid: boolean;
  expired: boolean;
  reason?: string;
  header?: Record<string, unknown>;
  payload?: T;
}

/** Verifies an HS256 JWT signature via Web Crypto and checks optional `exp`/`nbf` timestamps. */
export async function verifyJwt<T = Record<string, unknown>>(
  token: string,
  secret: string | Uint8Array,
  { checkExpiry = true, clockToleranceSec = 0 }: { checkExpiry?: boolean; clockToleranceSec?: number } = {}
): Promise<JwtVerifyResult<T>> {
  const parts = String(token ?? '').split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    return { valid: false, expired: false, reason: 'MALFORMED_TOKEN' };
  }
  try {
    const header = JSON.parse(new TextDecoder().decode(cryptoFromB64(parts[0]))) as Record<string, unknown>;
    const payload = JSON.parse(new TextDecoder().decode(cryptoFromB64(parts[1]))) as T & {
      exp?: number;
      nbf?: number;
    };
    if (header.alg !== 'HS256') {
      return { valid: false, expired: false, reason: 'UNSUPPORTED_ALG', header, payload };
    }
    const sigOk = await verifyHmac(`${parts[0]}.${parts[1]}`, parts[2], secret, 'base64url');
    if (!sigOk) {
      return { valid: false, expired: false, reason: 'INVALID_SIGNATURE', header, payload };
    }
    const nowSec = Math.floor(Date.now() / 1000);
    const tol = Math.max(0, clockToleranceSec);
    if (checkExpiry && typeof payload.exp === 'number' && nowSec - tol >= payload.exp) {
      return { valid: false, expired: true, reason: 'TOKEN_EXPIRED', header, payload };
    }
    if (checkExpiry && typeof payload.nbf === 'number' && nowSec + tol < payload.nbf) {
      return { valid: false, expired: false, reason: 'TOKEN_NOT_ACTIVE', header, payload };
    }
    return { valid: true, expired: false, header, payload };
  } catch {
    return { valid: false, expired: false, reason: 'INVALID_JSON' };
  }
}
