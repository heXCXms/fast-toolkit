<div align="center">

  # `fast-toolkit`

  **High-performance, TypeScript-first, zero-dependency, tree-shakable JavaScript &amp; TypeScript utility library — compact, type-safe, and built for modern runtimes.**

  [![npm version](https://img.shields.io/badge/npm-1.2.0-cb3837?logo=npm&logoColor=white)](https://www.npmjs.com/package/fast-toolkit)
  [![TypeScript](https://img.shields.io/badge/TypeScript-First--Class_Types-3178c6?logo=typescript&logoColor=white)](https://www.npmjs.com/package/fast-toolkit)
  [![Zero Dependencies](https://img.shields.io/badge/dependencies-0-22c55e)](https://github.com/heXCXms/fast-toolkit)
  [![License: MIT](https://img.shields.io/badge/license-MIT-a3e635)](LICENSE)
  [![Buy Me a Coffee](https://img.shields.io/badge/Buy_Me_a_Coffee-msuthar-FFDD00?logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/msuthar)

  [**Live Retro Playground &amp; Docs**](https://fast-toolkit-docs.web.app/) · [**GitHub Repository**](https://github.com/heXCXms/fast-toolkit) · [**npm (`~hexcxms`)**](https://www.npmjs.com/~hexcxms)

</div>

---

## Why `fast-toolkit`?

**`fast-toolkit`** delivers **400** clean, expressive TypeScript &amp; JavaScript utilities with **zero runtime dependencies**, **strict TypeScript types**, and real-world API client, HTML toast, JWT/AES-GCM crypto, compression, FormData/cookie, image/HEIC, CSV, and formatting helpers out of the box:

- **TypeScript-First (No `@types/*` Needed):** Full `.d.ts` type definitions included—strict generics for `pick`, `omit`, `uniqBy`, `groupBy`, `partition`, `pipe`, `produce`, `createEmitter`, `createSignal`, `createApiClient`, `showToast`, `verifyJwt`, `createStorage`, type-narrowing `isDefined()`, assertion `invariant()`, and `assertNever()`.
- **High Performance:** Fast-path loops with precompiled RegExps and zero wrapper overhead—up to **4M+ ops/sec** on object/string helpers (`npm run bench`).
- **Lightweight & Tree-Shakable:** All-in-one full bundle with **400** exports and 16 tree-shakable ESM subpaths (`fast-toolkit/array`, `fast-toolkit/web`, `fast-toolkit/crypto`, `fast-toolkit/stream`, `fast-toolkit/media`, etc.) starting at **~0.39 KB gzipped**.
- **Zero Dependencies & Safe by Design:** 0 runtime dependencies, zero `eval`/`Function` usage, XSS-escaped HTML templates, and built-in guards against `__proto__`, `constructor`, and `prototype` pollution.
- **v1.2.0 Modern Web, API Client, Toast & Media Powerups:** Added `createApiClient`, `apiRequest`, `fetchJson`, `showToast`, `renderHtmlTemplate`, `dismissToast`, `clearToasts`, `createStorage`, `downloadFile`, `formToObject`, `objectToFormData`, `parseCookies`, `serializeCookie`, `detectImageFormat`, `getImageDimensions`, `imageToBase64`, `base64ToBlob`, `convertImage`, `heicToJpg`, `sha256`, `hmacSha256`, `verifyHmac`, `encryptText`, `decryptText`, `verifyJwt`, `hashObject`, `randomToken`, `compressText`, `decompressText`, `streamLines`, `graphemes`, `segmentWords`, `formatList`, `pluralize`, `formatNumber`, `maskEmail`, `ensureError`, `setUnion`, `withTimeoutSignal`, `withResolvers`, `pSettled`, `measureAsync`, `createCache`, `stopwatch`, `singleFlight`, `parseJwt`, `isValidUrl`, `matchUrlPattern`, `copyText`, `readClipboard`, `createBroadcast`.

---

## Why Choose `fast-toolkit` Over Legacy & Multi-Package Stacks?

| Capability | `fast-toolkit` v1.2.0 | Legacy ES5 Utility Libraries | Multi-Package DIY Stack |
| --- | --- | --- | --- |
| **Runtime Dependencies** | **0 dependencies** | Often 0 (legacy core only) | 5–12 separate packages + sub-deps |
| **Native Modern Engine** | Web Crypto (`AES-GCM`, `HMAC`, `SHA-256`), `CompressionStream`, `Intl.Segmenter`, `AbortSignal.any`, `FormData` | Built around ES5 polyfills & loops | Mixed API styles, duplicate polyfills |
| **Included Domains** | **400 APIs**: Collections, Async Queues, API Client, HTML Toasts, Crypto/JWT, Streams, Media/HEIC, Cookies/Storage | Collections, objects, strings only | Requires separate HTTP, toast, JWT, gzip, CSV & clone libs |
| **TypeScript Types** | **First-class `.d.ts` built-in** (strict narrowing & pipeline types) | Separate `@types/*` package | Version mismatches across packages |
| **Resilient API + Error Toast** | `createApiClient` (LRU/TTL cache + backoff retry + GET dedupe) + XSS-safe `showToast` | Not included | Manual `fetch` + interceptor + UI toast glue |
| **Security Hardening** | Zero `eval`, `__proto__` guards on paths/forms/cookies, HTML-escaped templates | Varying path guards | Easy to miss sanitization per package |

---

## Installation

```bash
npm install fast-toolkit
```

### Usage Examples

#### 1. TypeScript & Tree-Shakable ES Modules (Recommended)
```ts
import {
  poll,
  createQueue,
  circuitBreaker,
  produce,
  redact,
  toCsv,
  createSignal,
  pipe,
  isDefined,
} from 'fast-toolkit';
import { retry, pFilter } from 'fast-toolkit/async';

// 1. Immutable nested updates without mutating source
const nextState = produce({ count: 1, tags: ['ts'] }, (draft) => {
  draft.count += 4;
  draft.tags.push('v1.1');
});

// 2. Redact sensitive keys recursively before logging
const safeLog = redact({ user: 'heXCXms', auth: { token: 'secret-99', scope: 'admin' } });
// => { user: 'heXCXms', auth: { token: '[REDACTED]', scope: 'admin' } }

// 3. Reactive signal & bounded async queue
const progress = createSignal(0);
const queue = createQueue({ concurrency: 3 });

// 4. Strict TypeScript narrowing inside pipe()
const emails = pipe(
  ['a@example.com', null, 'b@example.com'],
  (list) => list.filter(isDefined) // string[]
);
```

#### 2. CommonJS
```js
const ft = require('fast-toolkit');

console.log(ft.formatCurrency(1250.5, 'USD', 'en-US')); // '$1,250.50'
console.log(ft.fuzzyMatch('ftk', 'fast-toolkit'));       // { matched: true, score: ... }
```

#### 3. Free CDN & Browser `<script>`
```html
<!-- Global browser bundle (window.FastToolkit / window._ft) -->
<script src="https://fast-toolkit-docs.web.app/cdn/fast-toolkit.min.js"></script>
<script>
  const { produce, slugify, uuid } = window.FastToolkit;
  console.log(slugify('Hello fast-toolkit!'), uuid());
</script>

<!-- Or ES Module via CDN -->
<script type="module">
  import { toCsv, parseCsv, relativeTime } from 'https://fast-toolkit-docs.web.app/cdn/fast-toolkit.esm.js';
</script>
```

---

## What's New in v1.2.0 (API Client, HTML Toasts, Crypto, Streams & Media)

| Category | New Methods | Use Case |
| --- | --- | --- |
| **API Client & Resilience** | `createApiClient`, `apiRequest`, `fetchJson`, `ApiError` | Typed fetch wrapper with TTL/LRU cache, exponential retry, in-flight GET dedupe, abort timeout, and hooks |
| **Dynamic HTML Toast** | `showToast`, `renderHtmlTemplate`, `dismissToast`, `clearToasts` | Inject JSON values into inline HTML or external `.html` templates (`htmlUrl`) and display toasts at any screen position—auto-triggered on API failure via `errorToast` |
| **Image, Base64 & HEIC** | `detectImageFormat`, `isImage`, `isHeic`, `getImageDimensions`, `toBase64`, `fromBase64`, `base64UrlEncode`, `base64UrlDecode`, `toDataUrl`, `parseDataUrl`, `imageToBase64`, `base64ToBlob`, `convertImage`, `heicToJpg` | Magic-byte image sniffing, zero-dep header dimension parsing, Base64/DataURL/Blob codecs, canvas resizing/conversion, HEIC-to-JPG helper |
| **Web Crypto & Security** | `sha256`, `hmacSha256`, `verifyHmac`, `encryptText`, `decryptText`, `hashObject`, `randomToken`, `parseJwt`, `isValidUrl` | Web Crypto SHA-256, HMAC signing/verification, AES-256-GCM + PBKDF2 encryption, deterministic object hashing, CSPRNG tokens |
| **Streams & Compression** | `compressText`, `decompressText`, `streamToBytes`, `streamToText` | Native `CompressionStream`/`DecompressionStream` (`gzip`/`deflate`) and `ReadableStream` readers |
| **Modern Intl & Async** | `graphemes`, `segmentWords`, `formatList`, `pluralize`, `formatNumber`, `setUnion`, `withTimeoutSignal`, `withResolvers`, `pSettled`, `measureAsync`, `createCache`, `stopwatch`, `singleFlight`, `matchUrlPattern`, `copyText`, `readClipboard`, `createBroadcast` | `Intl.Segmenter`, `Intl.ListFormat`, `Intl.PluralRules`, `Promise.withResolvers`, `AbortSignal.any`, `URLPattern`, Clipboard, BroadcastChannel |

```ts
import { createApiClient, showToast } from 'fast-toolkit/web';

const api = createApiClient({
  baseUrl: 'https://api.example.com',
  cacheTtl: 30_000,
  retry: { attempts: 3, delay: 250, backoff: 2 },
  errorToast: {
    position: 'bottom-right', // or 'top-right' | 'top-left' | 'top-center' | 'bottom-left' | 'bottom-center'
    htmlUrl: '/templates/api-error.html', // or inline html string with {{status}}, {{message}}, {{url}}, {{method}}
    duration: 5000,
  },
});

const users = await api.get('/users'); // Retries transient 5xx, dedupes concurrent calls, caches response, and auto-shows HTML toast on failure!
```

## What's New in v1.1.0 (24 New Developer Utilities)

| Category | New Methods | Use Case |
| --- | --- | --- |
| **Async & Rate Limit** | `poll`, `pFilter`, `createQueue`, `circuitBreaker`, `batchAsync`, `rateLimit` | Polling until ready, concurrent filtering, bounded task queues, resilient API breakers, request batching, sliding-window rate limits |
| **State & Events** | `createSignal`, `createEmitter`, `produce` | Framework-agnostic reactive signals, typed pub/sub event bus, immutable draft updates |
| **Object & Security** | `redact`, `sortKeys`, `renameKeys` | Log secret masking, deterministic JSON key sorting, safe immutable key renaming |
| **Array & Collection** | `windowed`, `binarySearch`, `pivot` | Sliding windows, O(log n) sorted lookup, matrix cross-tabulation |
| **String & CSV** | `interpolate`, `fuzzyMatch`, `stripAnsi`, `toCsv`, `parseCsv` | Eval-free template interpolation, command-palette fuzzy scoring, ANSI log stripping, RFC-4180 CSV serialization/parsing |
| **Date, Number & Util** | `relativeTime`, `formatCurrency`, `uuid`, `coalesce` | Localized relative dates, Intl currency formatting, RFC-4122 v4 UUIDs, lazy fallback coalescing |

---

## Complete API Categories

- **Array:** `chunk`, `compact`, `concat`, `difference`, `differenceBy`, `differenceWith`, `drop`, `dropRight`, `dropWhile`, `dropRightWhile`, `fill`, `findIndex`, `findLastIndex`, `first`, `head`, `flatten`, `flattenDeep`, `flattenDepth`, `fromPairs`, `indexOf`, `initial`, `intersection`, `intersectionBy`, `intersectionWith`, `join`, `last`, `lastIndexOf`, `nth`, `pull`, `pullAll`, `pullAt`, `remove`, `reverse`, `slice`, `sortedIndex`, `sortedUniq`, `tail`, `take`, `takeRight`, `takeWhile`, `takeRightWhile`, `union`, `unionBy`, `uniq`, `uniqBy`, `uniqWith`, `unzip`, `without`, `xor`, `xorBy`, `zip`, `zipObject`, `toggle`, `move`, `insertAt`, `removeAt`, `paginate`, `windowed`, `binarySearch`
- **Collection:** `countBy`, `each`, `eachRight`, `every`, `filter`, `find`, `findLast`, `flatMap`, `flatMapDeep`, `flatMapDepth`, `forEach`, `forEachRight`, `groupBy`, `groupMap`, `includes`, `indexBy`, `invokeMap`, `keyBy`, `map`, `orderBy`, `partition`, `pivot`, `reduce`, `reduceRight`, `reject`, `sample`, `sampleSize`, `shuffle`, `size`, `some`, `sortBy`
- **Object:** `assign`, `assignIn`, `extend`, `at`, `defaults`, `defaultsDeep`, `entries`, `entriesIn`, `toPairs`, `toPairsIn`, `findKey`, `findLastKey`, `forIn`, `forOwn`, `functions`, `functionsIn`, `get`, `has`, `hasIn`, `invert`, `invertBy`, `keys`, `keysIn`, `mapKeys`, `mapValues`, `merge`, `mergeWith`, `omit`, `omitBy`, `pick`, `pickBy`, `result`, `set`, `setWith`, `transform`, `unset`, `update`, `updateWith`, `values`, `valuesIn`, `diff`, `prune`, `flattenObject`, `unflattenObject`, `freezeDeep`, `produce`, `redact`, `sortKeys`, `renameKeys`
- **String:** `camelCase`, `capitalize`, `deburr`, `endsWith`, `escape`, `escapeRegExp`, `kebabCase`, `lowerCase`, `lowerFirst`, `pad`, `padEnd`, `padStart`, `repeat`, `replace`, `snakeCase`, `split`, `startCase`, `startsWith`, `toLower`, `toUpper`, `trim`, `trimEnd`, `trimStart`, `truncate`, `unescape`, `upperCase`, `upperFirst`, `words`, `slugify`, `mask`, `truncateWords`, `stripHtml`, `formatBytes`, `interpolate`, `fuzzyMatch`, `stripAnsi`, `toCsv`, `parseCsv`
- **Lang & TypeScript Guards:** `castArray`, `clone`, `cloneWith`, `cloneDeep`, `cloneDeepWith`, `conformsTo`, `eq`, `gt`, `gte`, `lt`, `lte`, `isArguments`, `isArray`, `isArrayBuffer`, `isArrayLike`, `isArrayLikeObject`, `isBoolean`, `isDate`, `isDefined`, `isElement`, `isEmpty`, `isEqual`, `isEqualWith`, `isError`, `isFinite`, `isFunction`, `isInteger`, `isLength`, `isMap`, `isMatch`, `isMatchWith`, `isNaN`, `isNative`, `isNil`, `isNonEmpty`, `isNull`, `isNumber`, `isObject`, `isObjectLike`, `isPlainObject`, `isRegExp`, `isSafeInteger`, `isSet`, `isString`, `isSymbol`, `isTypedArray`, `isUndefined`, `isWeakMap`, `isWeakSet`, `safeJsonParse`, `toArray`, `toFinite`, `toInteger`, `toLength`, `toNumber`, `toPlainObject`, `toSafeInteger`, `toString`
- **Function:** `after`, `ary`, `before`, `bind`, `curry`, `curryRight`, `debounce`, `defer`, `delay`, `flip`, `memoize`, `negate`, `once`, `overArgs`, `partial`, `partialRight`, `rateLimit`, `rearg`, `rest`, `spread`, `throttle`, `unary`, `wrap`
- **Async:** `sleep`, `timeout`, `retry`, `pMap`, `pFilter`, `debounceAsync`, `throttleAsync`, `tryCatch`, `poll`, `createQueue`, `circuitBreaker`, `batchAsync`
- **Math, Number & Date:** `add`, `subtract`, `multiply`, `divide`, `ceil`, `floor`, `round`, `sum`, `sumBy`, `mean`, `meanBy`, `max`, `maxBy`, `min`, `minBy`, `median`, `percent`, `clamp`, `inRange`, `random`, `randomInt`, `formatCurrency`, `now`, `formatDuration`, `relativeTime`
- **Util & Seq:** `attempt`, `cond`, `conforms`, `constant`, `defaultTo`, `flow`, `flowRight`, `identity`, `iteratee`, `matches`, `matchesProperty`, `method`, `methodOf`, `noop`, `nthArg`, `over`, `overEvery`, `overSome`, `property`, `propertyOf`, `range`, `rangeRight`, `stubArray`, `stubFalse`, `stubObject`, `stubString`, `stubTrue`, `times`, `toPath`, `uniqueId`, `invariant`, `assertNever`, `parseQuery`, `buildQuery`, `createEmitter`, `uuid`, `coalesce`, `pipe`, `tap`, `thru`, `chain`, `createSignal`

---

## Interactive Browser Console & Development

- Open [`examples/index.html`](examples/index.html) or [`docs/index.html`](docs/index.html) directly in your browser (works offline via `file://`), or visit [**fast-toolkit-docs.web.app**](https://fast-toolkit-docs.web.app/):
  ```bash
  npm run example   # Serves retro interactive playground at http://localhost:4173/
  npm test          # Builds ESM/CJS/browser/CDN bundles, typechecks, and runs all tests
  npm run bench     # Runs micro-benchmarks (ops/sec)
  npm run size      # Prints per-module & gzip bundle size report
  ```

---

## Support `fast-toolkit`

Built and maintained by [**heXCXms**](https://github.com/heXCXms) — creator of [VertexNG](https://github.com/heXCXms/VertexNG).

If `fast-toolkit` saves you bundle size or development time, you can support ongoing development with a coffee:

<div align="center">

  <a href="https://www.buymeacoffee.com/msuthar">
    <img
      src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png"
      alt="Buy Me a Coffee"
      width="200"
    />
  </a>

</div>

---

## License

Licensed under the [MIT License](LICENSE).
