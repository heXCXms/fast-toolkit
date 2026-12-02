<div align="center">

  # StrideDash (`stridedash`)

  **Zero-dependency, ultra-lightweight, tree-shakable modern JavaScript &amp; TypeScript utility library — a faster, safer Lodash alternative.**

  [![npm version](https://img.shields.io/badge/npm-1.0.0-cb3837?logo=npm&logoColor=white)](https://www.npmjs.com/package/stridedash)
  [![Zero Dependencies](https://img.shields.io/badge/dependencies-0-22c55e)](https://github.com/heXCXms/stridedash)
  [![Gzip Size](https://img.shields.io/badge/gzip-~15.1_KB_full-38bdf8)](https://github.com/heXCXms/stridedash)
  [![TypeScript](https://img.shields.io/badge/TypeScript-Ready-3178c6?logo=typescript&logoColor=white)](https://github.com/heXCXms/stridedash)
  [![License: MIT](https://img.shields.io/badge/license-MIT-a3e635)](LICENSE)

  [**Live Playground &amp; Docs**](https://hexcxms.github.io/stridedash/) · [**GitHub Repository**](https://github.com/heXCXms/stridedash) · [**npm Profile (`~hexcxms`)**](https://www.npmjs.com/~hexcxms)

</div>

---

## Why StrideDash?

**StrideDash** keeps the familiar, ergonomic API developers love from **Lodash**, while shedding ES5 legacy bloat and adding the modern utilities Lodash never shipped:

- **Zero Runtime Dependencies** — 100% pure ES2022+ JavaScript with strict TypeScript `.d.ts` declarations included.
- **Smaller Than Lodash** — Full bundle is **~15.14 KB gzipped** (**~36.9% smaller** than Lodash v4.18's ~24 KB gzipped), and per-module ESM imports are just **0.25–2.37 KB gzipped**.
- **Tree-Shakable Subpath Exports** — Import only what you need (`stridedash/array`, `stridedash/async`, `stridedash/object`) with `"sideEffects": false`.
- **Prototype-Pollution Safe by Design** — Path operations (`get`, `set`, `unset`, `merge`, `omit`, `unflattenObject`) block `__proto__`, `constructor`, and `prototype` keys, and no `eval` / `Function()` templating is used.
- **Modern Unique Utilities Built In** — Includes async concurrency (`retry`, `pMap`, `timeout`, `debounceAsync`, `throttleAsync`, `tryCatch`), deep `diff` & `prune`, immutable UI array helpers (`toggle`, `move`, `paginate`), bounded TTL+LRU `memoize`, `slugify`, `mask`, `formatBytes`, and tree-shakable `pipe()`.

---

## Bundle Size Comparison

Measured directly via `npm run size` (`zlib.gzipSync`, level 9):

| Build / Module | Minified | Gzipped | Notes |
| --- | --- | --- | --- |
| **Lodash v4.18 (Full)** | ~70.00 KB | ~24.00 KB | Includes ES5 shims & `_.template` |
| **StrideDash (Full Bundle)** | **59.10 KB** | **15.14 KB** | **~36.9% smaller** + includes async & modern helpers |
| `stridedash/async` | 2.14 KB | **0.91 KB** | `retry`, `pMap`, `timeout`, `debounceAsync`, `tryCatch` |
| `stridedash/string` | 4.73 KB | **1.48 KB** | Case helpers + `slugify`, `mask`, `formatBytes` |
| `stridedash/object` | 9.41 KB | **2.22 KB** | `get`, `set`, `merge`, `diff`, `prune`, `flattenObject` |
| `stridedash/array` | 9.94 KB | **2.37 KB** | `chunk`, `uniqBy`, `toggle`, `move`, `paginate` |
| `stridedash/number` / `date` | 0.86 / 0.45 KB | **0.37 / 0.26 KB** | `clamp`, `randomInt`, `formatDuration` |

---

## Installation

```bash
npm install stridedash
```

### Usage Examples

#### 1. Tree-Shakable ES Modules (Recommended)
```ts
import { chunk, uniqBy, toggle, retry, prune, diff, pipe } from 'stridedash';
// Or import by module for maximum tree-shaking:
import { debounceAsync, pMap } from 'stridedash/async';
import { slugify, mask } from 'stridedash/string';

const cleanPayload = prune({ name: 'StrideDash', empty: '', nil: null });
// => { name: 'StrideDash' }

const changes = diff({ role: 'user', active: true }, { role: 'admin', active: true });
// => { added: {}, removed: {}, changed: { role: { from: 'user', to: 'admin' } } }

const data = await retry(() => fetch('/api/users').then((r) => r.json()), {
  attempts: 3,
  delay: 200,
  backoff: 2,
});
```

#### 2. CommonJS
```js
const sd = require('stridedash');

console.log(sd.camelCase('hello_world')); // 'helloWorld'
console.log(sd.mask('9876543210'));      // '98******10'
```

#### 3. Free CDN & Pure Browser `<script>` (jsDelivr, unpkg, or Firebase CDN)
```html
<!-- Global browser bundle (window.StrideDash / window._sd) via jsDelivr or unpkg -->
<script src="https://cdn.jsdelivr.net/npm/stridedash@1/dist/stridedash.browser.js"></script>
<!-- Or ES Module via CDN -->
<script type="module">
  import { chunk, slugify, toggle } from 'https://cdn.jsdelivr.net/npm/stridedash@1/dist/stridedash.min.js';
  console.log(slugify('Hello StrideDash!')); // 'hello-stridedash'
</script>
```

Once deployed on Firebase Hosting, your own Google-hosted CDN endpoints are also live at:
- `https://<your-project-id>.web.app/cdn/stridedash.min.js` (IIFE/Global)
- `https://<your-project-id>.web.app/cdn/stridedash.esm.js` (ES Module)

---

## Unique Modern Methods (Beyond Lodash)

| Category | New Methods | What They Solve |
| --- | --- | --- |
| **Async** | `sleep`, `timeout`, `retry`, `pMap`, `debounceAsync`, `throttleAsync`, `tryCatch` | Promise retries with backoff, bounded concurrency, Promise-returning debounce, Go-style `[err, data]` tuples |
| **Object** | `diff`, `prune`, `flattenObject`, `unflattenObject`, `freezeDeep` | Structural diffs, stripping empty form/API fields, dot-path flattening, deep immutability |
| **Array (UI State)** | `toggle`, `move`, `insertAt`, `removeAt`, `paginate` | Immutable list selection, drag-and-drop reordering, and clean pagination metadata |
| **Collection** | `groupMap`, `indexBy` | `Map`-based grouping preserving non-string keys |
| **Function** | `memoize(fn, { ttl, maxSize })` | Prevents unbounded memory leaks with TTL expiration and LRU eviction |
| **String** | `slugify`, `mask`, `truncateWords`, `stripHtml`, `formatBytes` | URL slugs, PII masking, word-safe truncation, byte formatting |
| **Seq & Util** | `pipe`, `invariant`, `assertNever`, `parseQuery`, `buildQuery`, `safeJsonParse` | Tree-shakable composition, strict TypeScript assertions, safe JSON & URL query helpers |
| **Math / Number / Date** | `median`, `percent`, `randomInt`, `formatDuration` | Statistical median, safe percentages, inclusive random integers, readable durations |

---

## Complete API Categories

- **Array:** `chunk`, `compact`, `concat`, `difference`, `differenceBy`, `differenceWith`, `drop`, `dropRight`, `dropWhile`, `dropRightWhile`, `fill`, `findIndex`, `findLastIndex`, `first`, `head`, `flatten`, `flattenDeep`, `flattenDepth`, `fromPairs`, `indexOf`, `initial`, `intersection`, `intersectionBy`, `intersectionWith`, `join`, `last`, `lastIndexOf`, `nth`, `pull`, `pullAll`, `pullAt`, `remove`, `reverse`, `slice`, `sortedIndex`, `sortedUniq`, `tail`, `take`, `takeRight`, `takeWhile`, `takeRightWhile`, `union`, `unionBy`, `uniq`, `uniqBy`, `uniqWith`, `unzip`, `without`, `xor`, `xorBy`, `zip`, `zipObject`, `toggle`, `move`, `insertAt`, `removeAt`, `paginate`
- **Collection:** `countBy`, `each`, `eachRight`, `every`, `filter`, `find`, `findLast`, `flatMap`, `flatMapDeep`, `flatMapDepth`, `forEach`, `forEachRight`, `groupBy`, `groupMap`, `includes`, `indexBy`, `invokeMap`, `keyBy`, `map`, `orderBy`, `partition`, `reduce`, `reduceRight`, `reject`, `sample`, `sampleSize`, `shuffle`, `size`, `some`, `sortBy`
- **Object:** `assign`, `assignIn`, `extend`, `at`, `defaults`, `defaultsDeep`, `entries`, `entriesIn`, `toPairs`, `toPairsIn`, `findKey`, `findLastKey`, `forIn`, `forOwn`, `functions`, `functionsIn`, `get`, `has`, `hasIn`, `invert`, `invertBy`, `keys`, `keysIn`, `mapKeys`, `mapValues`, `merge`, `mergeWith`, `omit`, `omitBy`, `pick`, `pickBy`, `result`, `set`, `setWith`, `transform`, `unset`, `update`, `updateWith`, `values`, `valuesIn`, `diff`, `prune`, `flattenObject`, `unflattenObject`, `freezeDeep`
- **String:** `camelCase`, `capitalize`, `deburr`, `endsWith`, `escape`, `escapeRegExp`, `kebabCase`, `lowerCase`, `lowerFirst`, `pad`, `padEnd`, `padStart`, `repeat`, `replace`, `snakeCase`, `split`, `startCase`, `startsWith`, `toLower`, `toUpper`, `trim`, `trimEnd`, `trimStart`, `truncate`, `unescape`, `upperCase`, `upperFirst`, `words`, `slugify`, `mask`, `truncateWords`, `stripHtml`, `formatBytes`
- **Lang:** `castArray`, `clone`, `cloneWith`, `cloneDeep`, `cloneDeepWith`, `conformsTo`, `eq`, `gt`, `gte`, `lt`, `lte`, `isArguments`, `isArray`, `isArrayBuffer`, `isArrayLike`, `isArrayLikeObject`, `isBoolean`, `isDate`, `isDefined`, `isElement`, `isEmpty`, `isEqual`, `isEqualWith`, `isError`, `isFinite`, `isFunction`, `isInteger`, `isLength`, `isMap`, `isMatch`, `isMatchWith`, `isNaN`, `isNative`, `isNil`, `isNonEmpty`, `isNull`, `isNumber`, `isObject`, `isObjectLike`, `isPlainObject`, `isRegExp`, `isSafeInteger`, `isSet`, `isString`, `isSymbol`, `isTypedArray`, `isUndefined`, `isWeakMap`, `isWeakSet`, `safeJsonParse`, `toArray`, `toFinite`, `toInteger`, `toLength`, `toNumber`, `toPlainObject`, `toSafeInteger`, `toString`
- **Function:** `after`, `ary`, `before`, `bind`, `curry`, `curryRight`, `debounce`, `defer`, `delay`, `flip`, `memoize`, `negate`, `once`, `overArgs`, `partial`, `partialRight`, `rearg`, `rest`, `spread`, `throttle`, `unary`, `wrap`
- **Async:** `sleep`, `timeout`, `retry`, `pMap`, `debounceAsync`, `throttleAsync`, `tryCatch`
- **Math, Number & Date:** `add`, `subtract`, `multiply`, `divide`, `ceil`, `floor`, `round`, `sum`, `sumBy`, `mean`, `meanBy`, `max`, `maxBy`, `min`, `minBy`, `median`, `percent`, `clamp`, `inRange`, `random`, `randomInt`, `now`, `formatDuration`
- **Util & Seq:** `attempt`, `cond`, `conforms`, `constant`, `defaultTo`, `flow`, `flowRight`, `identity`, `iteratee`, `matches`, `matchesProperty`, `method`, `methodOf`, `noop`, `nthArg`, `over`, `overEvery`, `overSome`, `property`, `propertyOf`, `range`, `rangeRight`, `stubArray`, `stubFalse`, `stubObject`, `stubString`, `stubTrue`, `times`, `toPath`, `uniqueId`, `invariant`, `assertNever`, `parseQuery`, `buildQuery`, `pipe`, `tap`, `thru`, `chain`

---

## Interactive Browser Example & Development

- Open [`examples/index.html`](examples/index.html) or [`docs/index.html`](docs/index.html) directly in your browser (works even via `file://` without a server!), or run:
  ```bash
  npm run example   # Serves interactive playground at http://localhost:4173/
  npm test          # Builds ESM/CJS/browser/CDN bundles and runs all unit tests
  npm run bench     # Runs micro-benchmarks (ops/sec) across core functions
  npm run size      # Prints per-module & gzip bundle size report
  ```

---

## Publishing to GitHub, Free Hosting (Firebase / GitHub Pages) & npm (`~hexcxms`)

1. **Push to GitHub (`https://github.com/heXCXms/stridedash`):**
   ```bash
   git remote add origin https://github.com/heXCXms/stridedash.git
   git push -u origin main
   ```
2. **Host Free Playground + CDN on Google Firebase Hosting (`*.web.app`):**
   `firebase.json` is already configured with `"public": "docs"`, clean URLs, and CORS headers on `/cdn/**`.
   ```bash
   npx -y firebase-tools@latest login
   npx -y firebase-tools@latest projects:create stridedash-docs --display-name "StrideDash Docs"
   npx -y firebase-tools@latest use stridedash-docs
   npx -y firebase-tools@latest deploy --only hosting
   ```
   Live at `https://stridedash-docs.web.app` (and `https://stridedash-docs.firebaseapp.com`).
3. **Or Enable GitHub Pages:** In your GitHub repo go to **Settings → Pages → GitHub Actions** (`.github/workflows/pages.yml` auto-deploys `docs/` to `https://hexcxms.github.io/stridedash/`).
4. **Publish to npm (`https://www.npmjs.com/~hexcxms`):**
   ```bash
   npm login
   npm publish --access public
   ```
   *(Or add `NPM_TOKEN` in GitHub Secrets and create a GitHub Release to auto-publish with provenance via `.github/workflows/publish.yml`.)*

---

## Support StrideDash

Built and maintained by [**heXCXms**](https://github.com/heXCXms) ([msuthar.work@gmail.com](mailto:msuthar.work@gmail.com)) — creator of [VertexNG](https://github.com/heXCXms/VertexNG).

If StrideDash saves you bundle size or development time, feel free to support ongoing maintenance:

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
