/** Zero-dependency Web Streams & native CompressionStream utilities (Node 18+ & Browsers). */

export type CompressionEncoding = 'gzip' | 'deflate' | 'deflate-raw';

const streamEncodeBytes = (input: string | Uint8Array | ArrayBuffer): Uint8Array<ArrayBuffer> => {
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

const streamToB64 = (bytes: Uint8Array): string => {
  const g = globalThis as { Buffer?: { from: (b: Uint8Array) => { toString: (e: string) => string } } };
  if (g.Buffer) return g.Buffer.from(bytes).toString('base64');
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
};

const streamFromB64 = (b64: string): Uint8Array<ArrayBuffer> => {
  const g = globalThis as { Buffer?: { from: (s: string, e: string) => Uint8Array } };
  const raw = g.Buffer
    ? g.Buffer.from(b64, 'base64')
    : Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
  const ab = new ArrayBuffer(raw.byteLength);
  const view = new Uint8Array(ab);
  view.set(raw);
  return view;
};

/** Reads all chunks from a Web `ReadableStream<Uint8Array>` into a single `Uint8Array`. */
export async function streamToBytes(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.byteLength > 0) {
        chunks.push(value);
        total += value.byteLength;
      }
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    merged.set(chunks[i], offset);
    offset += chunks[i].byteLength;
  }
  return merged;
}

/** Reads any `ReadableStream<Uint8Array | string>` into a decoded UTF-8 string. */
export async function streamToText(stream: ReadableStream<Uint8Array | string>): Promise<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let out = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (typeof value === 'string') out += value;
      else if (value) out += decoder.decode(value, { stream: true });
    }
    out += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  return out;
}

/** Compresses a string or binary payload using native Web `CompressionStream` (`gzip` / `deflate`). */
export async function compressText(
  input: string | Uint8Array | ArrayBuffer,
  { format = 'gzip', output = 'base64' }: { format?: CompressionEncoding; output?: 'base64' | 'bytes' } = {}
): Promise<string | Uint8Array> {
  const CS = (globalThis as { CompressionStream?: new (fmt: string) => TransformStream<Uint8Array, Uint8Array> }).CompressionStream;
  if (typeof CS !== 'function') {
    throw new Error('CompressionStream is unavailable in this runtime');
  }
  const bytes = streamEncodeBytes(input);
  const src = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
  const compressed = await streamToBytes(src.pipeThrough(new CS(format) as unknown as ReadableWritablePair<Uint8Array, Uint8Array>));
  return output === 'bytes' ? compressed : streamToB64(compressed);
}

/** Decompresses a Base64 string or binary buffer compressed via `CompressionStream` back into a UTF-8 string. */
export async function decompressText(
  input: string | Uint8Array | ArrayBuffer,
  { format = 'gzip' }: { format?: CompressionEncoding } = {}
): Promise<string> {
  const DS = (globalThis as { DecompressionStream?: new (fmt: string) => TransformStream<Uint8Array, Uint8Array> }).DecompressionStream;
  if (typeof DS !== 'function') {
    throw new Error('DecompressionStream is unavailable in this runtime');
  }
  const bytes = typeof input === 'string' ? streamFromB64(input) : streamEncodeBytes(input);
  const src = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
  return streamToText(src.pipeThrough(new DS(format) as unknown as ReadableWritablePair<Uint8Array, Uint8Array>));
}

/** Async generator streaming decoded UTF-8 lines incrementally from any Web `ReadableStream` (ideal for SSE/NDJSON). */
export async function* streamLines(
  stream: ReadableStream<Uint8Array | string>
): AsyncGenerator<string, void, unknown> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = typeof value === 'string' ? value : value ? decoder.decode(value, { stream: true }) : '';
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (let i = 0; i < lines.length; i++) {
        yield lines[i];
      }
    }
    buffer += decoder.decode();
    if (buffer.length > 0) yield buffer;
  } finally {
    reader.releaseLock();
  }
}
