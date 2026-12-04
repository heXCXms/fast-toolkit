/** Zero-dependency Image, Base64, Binary & DataURL utilities (Node 18+ & Browser). */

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

const MIME_BY_FORMAT: Record<ImageFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  heic: 'image/heic',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
};

const FORMAT_BY_MIME: Record<string, ImageFormat> = {
  'image/png': 'png',
  'image/jpeg': 'jpeg',
  'image/jpg': 'jpeg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/heic': 'heic',
  'image/heif': 'heic',
  'image/svg+xml': 'svg',
  'image/bmp': 'bmp',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
};

const HEIC_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1']);
const AVIF_BRANDS = new Set(['avif', 'avis']);
const DATA_URL_RE = /^data:([^;,]+)?((?:;[^;,=]+=[^;,]+)*)(;base64)?,([\s\S]*)$/i;

const asciiAt = (bytes: Uint8Array, offset: number, len: number): string => {
  if (bytes.length < offset + len) return '';
  let out = '';
  for (let i = 0; i < len; i++) out += String.fromCharCode(bytes[offset + i]);
  return out;
};

const toBytes = (input: Uint8Array | ArrayBuffer | string): Uint8Array => {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed.startsWith('<')) return new TextEncoder().encode(trimmed);
    return fromBase64(trimmed);
  }
  return new Uint8Array(0);
};

/** Encodes UTF-8 strings or binary buffers into standard Base64 across Node and Browsers. */
export function toBase64(input: string | Uint8Array | ArrayBuffer): string {
  const bytes =
    typeof input === 'string'
      ? new TextEncoder().encode(input)
      : input instanceof ArrayBuffer
      ? new Uint8Array(input)
      : input;
  const g = globalThis as { Buffer?: { from: (b: Uint8Array) => { toString: (enc: string) => string } } };
  if (g.Buffer) return g.Buffer.from(bytes).toString('base64');
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

/** Decodes a Base64 or DataURL string into a `Uint8Array`. */
export function fromBase64(base64: string): Uint8Array {
  const raw = String(base64 ?? '').trim();
  const commaIdx = raw.startsWith('data:') ? raw.indexOf(',') : -1;
  const clean = (commaIdx !== -1 ? raw.slice(commaIdx + 1) : raw).replace(/\s+/g, '');
  if (!clean) return new Uint8Array(0);
  const g = globalThis as { Buffer?: { from: (s: string, enc: string) => Uint8Array } };
  if (g.Buffer) {
    const buf = g.Buffer.from(clean, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Encodes UTF-8 strings or binary buffers into URL-safe unpadded Base64url (ideal for JWT/OAuth). */
export function base64UrlEncode(input: string | Uint8Array | ArrayBuffer): string {
  return toBase64(input).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Decodes a URL-safe Base64url string back into UTF-8 text. */
export function base64UrlDecode(str: string): string {
  const norm = String(str ?? '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
  return new TextDecoder().decode(fromBase64(padded));
}

/** Detects image format from magic bytes (`Uint8Array`, `ArrayBuffer`, Base64, or DataURL). */
export function detectImageFormat(input: Uint8Array | ArrayBuffer | string): ImageFormat | null {
  if (typeof input === 'string' && input.startsWith('data:')) {
    const parsed = parseDataUrl(input);
    if (parsed) {
      const fromBytes = detectImageFormat(parsed.bytes);
      if (fromBytes) return fromBytes;
      const mimeFmt = FORMAT_BY_MIME[parsed.mimeType.toLowerCase()];
      if (mimeFmt) return mimeFmt;
    }
  }
  let bytes: Uint8Array;
  try {
    bytes = toBytes(input);
  } catch {
    return null;
  }
  if (bytes.length < 2) return null;

  // PNG
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'png';
  }
  // JPEG
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  // GIF
  const sig6 = asciiAt(bytes, 0, 6);
  if (sig6 === 'GIF87a' || sig6 === 'GIF89a') return 'gif';
  // WebP
  if (asciiAt(bytes, 0, 4) === 'RIFF' && asciiAt(bytes, 8, 4) === 'WEBP') return 'webp';
  // BMP
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) return 'bmp';
  // ICO
  if (bytes.length >= 4 && bytes[0] === 0x00 && bytes[1] === 0x00 && bytes[2] === 0x01 && bytes[3] === 0x00) {
    return 'ico';
  }
  // ISO-BMFF (AVIF / HEIC)
  if (bytes.length >= 12 && asciiAt(bytes, 4, 4) === 'ftyp') {
    const brand = asciiAt(bytes, 8, 4).toLowerCase();
    if (AVIF_BRANDS.has(brand)) return 'avif';
    if (HEIC_BRANDS.has(brand)) return 'heic';
    for (let off = 16; off + 4 <= Math.min(bytes.length, 64); off += 4) {
      const compat = asciiAt(bytes, off, 4).toLowerCase();
      if (AVIF_BRANDS.has(compat)) return 'avif';
      if (HEIC_BRANDS.has(compat)) return 'heic';
    }
  }
  // SVG
  const head = new TextDecoder().decode(bytes.subarray(0, 256)).trimStart().toLowerCase();
  if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) return 'svg';

  return null;
}

/** Validates whether binary/Base64/DataURL input is a real image (optionally restricting allowed formats). */
export function isImage(input: Uint8Array | ArrayBuffer | string, allowedFormats?: readonly ImageFormat[]): boolean {
  const fmt = detectImageFormat(input);
  if (!fmt) return false;
  return allowedFormats?.length ? allowedFormats.includes(fmt) : true;
}

/** Checks ISO-BMFF `ftyp` magic headers to detect Apple HEIC/HEIF image containers accurately. */
export const isHeic = (input: Uint8Array | ArrayBuffer | string): boolean => detectImageFormat(input) === 'heic';

/** Zero-DOM binary header parser returning `{ width, height, format }` for PNG, JPEG, GIF, WebP, and BMP. */
export function getImageDimensions(input: Uint8Array | ArrayBuffer | string): ImageDimensions | null {
  let bytes: Uint8Array;
  try {
    bytes = toBytes(input);
  } catch {
    return null;
  }
  const format = detectImageFormat(bytes);
  if (!format) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (format === 'png' && bytes.length >= 24) {
    return { format, width: view.getUint32(16, false), height: view.getUint32(20, false) };
  }
  if (format === 'gif' && bytes.length >= 10) {
    return { format, width: view.getUint16(6, true), height: view.getUint16(8, true) };
  }
  if (format === 'bmp' && bytes.length >= 26) {
    return { format, width: view.getUint32(18, true), height: Math.abs(view.getInt32(22, true)) };
  }
  if (format === 'webp' && bytes.length >= 30) {
    const chunk = asciiAt(bytes, 12, 4);
    if (chunk === 'VP8X' && bytes.length >= 30) {
      const w = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
      const h = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
      return { format, width: w, height: h };
    }
    if (chunk === 'VP8L' && bytes.length >= 25) {
      const b0 = bytes[21], b1 = bytes[22], b2 = bytes[23], b3 = bytes[24];
      const w = 1 + (((b1 & 0x3f) << 8) | b0);
      const h = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
      return { format, width: w, height: h };
    }
    if (chunk === 'VP8 ' && bytes.length >= 30) {
      return { format, width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
    }
  }
  if (format === 'jpeg') {
    let i = 2;
    while (i + 8 < bytes.length) {
      if (bytes[i] !== 0xff) break;
      const marker = bytes[i + 1];
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
        i += 2;
        continue;
      }
      const segLen = view.getUint16(i + 2, false);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { format, height: view.getUint16(i + 5, false), width: view.getUint16(i + 7, false) };
      }
      if (segLen < 2) break;
      i += 2 + segLen;
    }
  }
  return null;
}

/** Converts bytes, Base64, or text into a `data:<mime>;base64,...` URI (auto-detecting image MIME). */
export function toDataUrl(input: Uint8Array | ArrayBuffer | string, mimeType?: string): string {
  if (typeof input === 'string' && input.startsWith('data:')) return input;
  const bytes =
    typeof input === 'string'
      ? input.trim().startsWith('<')
        ? new TextEncoder().encode(input.trim())
        : fromBase64(input)
      : input instanceof ArrayBuffer
      ? new Uint8Array(input)
      : input;
  const detected = detectImageFormat(bytes);
  const mime = mimeType || (detected ? MIME_BY_FORMAT[detected] : 'application/octet-stream');
  return `data:${mime};base64,${toBase64(bytes)}`;
}

/** Parses a `data:[mime][;base64],...` URI into `{ mimeType, isBase64, bytes, text }`. */
export function parseDataUrl(dataUrl: string): ParsedDataUrl | null {
  const match = String(dataUrl ?? '').match(DATA_URL_RE);
  if (!match) return null;
  const mimeType = match[1] || 'text/plain';
  const isBase64 = Boolean(match[3]);
  const payload = match[4] || '';
  const bytes = isBase64 ? fromBase64(payload) : new TextEncoder().encode(decodeURIComponent(payload));
  const text = new TextDecoder().decode(bytes);
  return { mimeType, isBase64, bytes, text };
}

/** Reads a `Blob` or `File` into a DataURL (`includePrefix = true`) or raw Base64 string. */
export async function imageToBase64(fileOrBlob: Blob, includePrefix = true): Promise<string> {
  const buf = await fileOrBlob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  if (!includePrefix) return toBase64(bytes);
  const detected = detectImageFormat(bytes);
  const mime = fileOrBlob.type || (detected ? MIME_BY_FORMAT[detected] : 'application/octet-stream');
  return `data:${mime};base64,${toBase64(bytes)}`;
}

/** Converts a Base64 or DataURL string into a `Blob`, auto-detecting MIME type from header or magic bytes. */
export function base64ToBlob(base64OrDataUrl: string, mimeType?: string): Blob {
  let mime = mimeType;
  let bytes: Uint8Array;
  if (String(base64OrDataUrl).startsWith('data:')) {
    const parsed = parseDataUrl(base64OrDataUrl);
    if (!parsed) throw new Error('Invalid DataURL');
    bytes = parsed.bytes;
    mime = mime || parsed.mimeType;
  } else {
    bytes = fromBase64(base64OrDataUrl);
  }
  if (!mime) {
    const fmt = detectImageFormat(bytes);
    mime = fmt ? MIME_BY_FORMAT[fmt] : 'application/octet-stream';
  }
  const ab = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(ab).set(bytes);
  return new Blob([ab], { type: mime });
}

const normalizeMime = (fmt: ConvertImageOptions['format'] = 'image/jpeg'): 'image/jpeg' | 'image/png' | 'image/webp' => {
  if (fmt === 'png' || fmt === 'image/png') return 'image/png';
  if (fmt === 'webp' || fmt === 'image/webp') return 'image/webp';
  return 'image/jpeg';
};

async function encodeBitmapToFormat(
  bitmap: ImageBitmap,
  { format = 'image/jpeg', quality = 0.9, maxWidth, maxHeight, output = 'blob' }: ConvertImageOptions
): Promise<Blob | string> {
  let w = bitmap.width;
  let h = bitmap.height;
  if (maxWidth && w > maxWidth) {
    h = Math.round((h * maxWidth) / w);
    w = maxWidth;
  }
  if (maxHeight && h > maxHeight) {
    w = Math.round((w * maxHeight) / h);
    h = maxHeight;
  }

  const mime = normalizeMime(format);
  let outBlob: Blob;
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0, w, h);
    outBlob = await canvas.convertToBlob({ type: mime, quality });
  } else if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0, w, h);
    outBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas export failed'))), mime, quality);
    });
  } else {
    throw new Error('convertImage requires a browser Canvas or OffscreenCanvas environment');
  }

  if (output === 'base64') return imageToBase64(outBlob, false);
  if (output === 'dataUrl') return imageToBase64(outBlob, true);
  return outBlob;
}

/** Browser image converter, resizer, and compressor (`Blob` / `Uint8Array` / DataURL -> JPEG/PNG/WebP). */
export async function convertImage(
  input: Blob | Uint8Array | ArrayBuffer | string,
  options: ConvertImageOptions = {}
): Promise<Blob | string> {
  if (typeof createImageBitmap !== 'function') {
    throw new Error('convertImage requires createImageBitmap in a browser runtime');
  }
  const blob =
    input instanceof Blob
      ? input
      : typeof input === 'string'
      ? base64ToBlob(input)
      : base64ToBlob(toDataUrl(input));
  const bitmap = await createImageBitmap(blob);
  try {
    return await encodeBitmapToFormat(bitmap, options);
  } finally {
    bitmap.close?.();
  }
}

/**
 * Converts a HEIC/HEIF image to JPEG using native OS/browser decoding (Safari/iOS/macOS) or an
 * optional external `decoder(bytes)` adapter (e.g. `heic2any`/`libheif` WASM). Throws
 * `UnsupportedCodecError` on runtimes without native HEVC support when no decoder is provided.
 */
export async function heicToJpg(
  input: Blob | Uint8Array | ArrayBuffer | string,
  options: HeicToJpgOptions = {}
): Promise<Blob | string> {
  const { decoder, quality = 0.92, maxWidth, maxHeight, output = 'blob' } = options;
  const sourceBlob =
    input instanceof Blob
      ? input
      : typeof input === 'string'
      ? base64ToBlob(input)
      : base64ToBlob(toDataUrl(input));

  if (decoder) {
    const bytes = new Uint8Array(await sourceBlob.arrayBuffer());
    const decoded = await decoder(bytes);
    return convertImage(decoded, { format: 'image/jpeg', quality, maxWidth, maxHeight, output });
  }

  try {
    return await convertImage(sourceBlob, { format: 'image/jpeg', quality, maxWidth, maxHeight, output });
  } catch {
    const err = new Error(
      'HEIC decoding is not natively supported in this runtime. Pass an external `decoder` (e.g. libheif/heic2any) or run in Safari/iOS.'
    );
    err.name = 'UnsupportedCodecError';
    throw err;
  }
}
