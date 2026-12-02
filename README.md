<div align="center">

  # `fast-toolkit`

  **High-performance, TypeScript-first, zero-dependency, tree-shakable JavaScript &amp; TypeScript utility library — a faster, smaller modern alternative to Lodash.**

  [![npm version](https://img.shields.io/badge/npm-1.0.0-cb3837?logo=npm&logoColor=white)](https://www.npmjs.com/package/fast-toolkit)
  [![TypeScript](https://img.shields.io/badge/TypeScript-First--Class_Types-3178c6?logo=typescript&logoColor=white)](https://www.npmjs.com/package/fast-toolkit)
  [![Zero Dependencies](https://img.shields.io/badge/dependencies-0-22c55e)](https://github.com/heXCXms/fast-toolkit)
  [![License: MIT](https://img.shields.io/badge/license-MIT-a3e635)](LICENSE)
  [![Buy Me a Coffee](https://img.shields.io/badge/Buy_Me_a_Coffee-msuthar-FFDD00?logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/msuthar)

  [**Live Interactive Playground &amp; Docs**](https://hexcxms.github.io/fast-toolkit/) · [**GitHub Repository**](https://github.com/heXCXms/fast-toolkit) · [**npm (`~hexcxms`)**](https://www.npmjs.com/~hexcxms)

</div>

---

## Why `fast-toolkit`?

**`fast-toolkit`** gives you Lodash-familiar utility names built on modern ES2022+ JavaScript APIs with **first-class TypeScript support**, **zero dependencies**, and **modern async/object/UI helpers** that Lodash lacks:

- **TypeScript-First (No `@types/*` Needed):** Full `.d.ts` type definitions included out of the box—strict generics for `pick`, `omit`, `uniqBy`, `groupBy`, `partition`, `pipe`, type-narrowing `isDefined()`, assertion `invariant()`, and `assertNever()`.
- **High Performance:** Fast-path loops with precompiled RegExps and zero wrapper overhead—up to **1.1M+ ops/sec** on string/object helpers (run `npm run bench` to verify locally).
- **Smaller Than Lodash:** Full bundle is **~15.53 KB gzipped** (**~35.3% smaller** than Lodash v4.18's ~24 KB gzipped), and per-module tree-shakable ESM imports are **0.25–2.51 KB gzipped**.
- **Zero Dependencies & Safe by Design:** 0 runtime dependencies, no `eval`/`Function` templating, and built-in guards against `__proto__`, `constructor`, and `prototype` pollution.
- **Unique Modern APIs:** Built-in async concurrency (`retry`, `pMap`, `timeout`, `debounceAsync`, `throttleAsync`, `tryCatch`), deep `diff` & `prune`, immutable UI array helpers (`toggle`, `move`, `paginate`), bounded TTL+LRU `memoize`, `slugify`, `mask`, `formatBytes`, and tree-shakable `pipe()`.

---

## Installation

```bash
npm install fast-toolkit
```

### Usage Examples

#### 1. TypeScript & Tree-Shakable ES Modules (Recommended)
```ts
import { chunk, uniqBy, toggle, retry, prune, diff, pipe, isDefined } from 'fast-toolkit';
// Or import individual modules for minimal bundle size:
import { debounceAsync, pMap } from 'fast-toolkit/async';
import { slugify, mask } from 'fast-toolkit/string';

interface User {
  id: number;
  role: 'admin' | 'user';
  email?: string;
}

const cleanPayload = prune({ name: 'fast-toolkit', empty: '', nil: null });
// => { name: 'fast-toolkit' }

const changes = diff({ role: 'user', active: true }, { role: 'admin', active: true });
// => { added: {}, removed: {}, changed: { role: { from: 'user', to: 'admin' } } }

const activeEmails = pipe(
  ['a@example.com', null, 'b@example.com'],
  (list) => list.filter(isDefined) // TypeScript narrows to string[]
);

const data = await retry(() => fetch('/api/users').then((r) => r.json() as Promise<User[]>), {
  attempts: 3,
  delay: 200,
  backoff: 2,
});
```

#### 2. CommonJS
```js
const ft = require('fast-toolkit');

console.log(ft.camelCase('hello_world')); // 'helloWorld'
console.log(ft.mask('9876543210'));      // '98******10'
```

#### 3. Free CDN & Browser `<script>` (jsDelivr, unpkg, or Firebase CDN)
```html
<!-- Global browser bundle (window.FastToolkit / window._ft) via jsDelivr or unpkg -->
<script src="https://cdn.jsdelivr.net/npm/fast-toolkit@1/dist/fast-toolkit.browser.js"></script>
<script>
  const { chunk, slugify, toggle } = window.FastToolkit;
  console.log(slugify('Hello fast-toolkit!')); // 'hello-fast-toolkit'
</script>

<!-- Or ES Module via CDN -->
<script type="module">
  import { debounceAsync, prune } from 'https://cdn.jsdelivr.net/npm/fast-toolkit@1/dist/fast-toolkit.min.js';
</script>
```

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
| **TypeScript & Util** | `pipe`, `isDefined`, `isNonEmpty`, `invariant`, `assertNever`, `parseQuery`, `buildQuery`, `safeJsonParse` | Tree-shakable typed composition, TypeScript narrowing & assertions, safe JSON & URL query helpers |
| **Math / Number / Date** | `median`, `percent`, `randomInt`, `formatDuration` | Statistical median, safe percentages, inclusive random integers, readable durations |

---

## Complete API Categories

- **Array:** `chunk`, `compact`, `concat`, `difference`, `differenceBy`, `differenceWith`, `drop`, `dropRight`, `dropWhile`, `dropRightWhile`, `fill`, `findIndex`, `findLastIndex`, `first`, `head`, `flatten`, `flattenDeep`, `flattenDepth`, `fromPairs`, `indexOf`, `initial`, `intersection`, `intersectionBy`, `intersectionWith`, `join`, `last`, `lastIndexOf`, `nth`, `pull`, `pullAll`, `pullAt`, `remove`, `reverse`, `slice`, `sortedIndex`, `sortedUniq`, `tail`, `take`, `takeRight`, `takeWhile`, `takeRightWhile`, `union`, `unionBy`, `uniq`, `uniqBy`, `uniqWith`, `unzip`, `without`, `xor`, `xorBy`, `zip`, `zipObject`, `toggle`, `move`, `insertAt`, `removeAt`, `paginate`
- **Collection:** `countBy`, `each`, `eachRight`, `every`, `filter`, `find`, `findLast`, `flatMap`, `flatMapDeep`, `flatMapDepth`, `forEach`, `forEachRight`, `groupBy`, `groupMap`, `includes`, `indexBy`, `invokeMap`, `keyBy`, `map`, `orderBy`, `partition`, `reduce`, `reduceRight`, `reject`, `sample`, `sampleSize`, `shuffle`, `size`, `some`, `sortBy`
- **Object:** `assign`, `assignIn`, `extend`, `at`, `defaults`, `defaultsDeep`, `entries`, `entriesIn`, `toPairs`, `toPairsIn`, `findKey`, `findLastKey`, `forIn`, `forOwn`, `functions`, `functionsIn`, `get`, `has`, `hasIn`, `invert`, `invertBy`, `keys`, `keysIn`, `mapKeys`, `mapValues`, `merge`, `mergeWith`, `omit`, `omitBy`, `pick`, `pickBy`, `result`, `set`, `setWith`, `transform`, `unset`, `update`, `updateWith`, `values`, `valuesIn`, `diff`, `prune`, `flattenObject`, `unflattenObject`, `freezeDeep`
- **String:** `camelCase`, `capitalize`, `deburr`, `endsWith`, `escape`, `escapeRegExp`, `kebabCase`, `lowerCase`, `lowerFirst`, `pad`, `padEnd`, `padStart`, `repeat`, `replace`, `snakeCase`, `split`, `startCase`, `startsWith`, `toLower`, `toUpper`, `trim`, `trimEnd`, `trimStart`, `truncate`, `unescape`, `upperCase`, `upperFirst`, `words`, `slugify`, `mask`, `truncateWords`, `stripHtml`, `formatBytes`
- **Lang & TypeScript Guards:** `castArray`, `clone`, `cloneWith`, `cloneDeep`, `cloneDeepWith`, `conformsTo`, `eq`, `gt`, `gte`, `lt`, `lte`, `isArguments`, `isArray`, `isArrayBuffer`, `isArrayLike`, `isArrayLikeObject`, `isBoolean`, `isDate`, `isDefined`, `isElement`, `isEmpty`, `isEqual`, `isEqualWith`, `isError`, `isFinite`, `isFunction`, `isInteger`, `isLength`, `isMap`, `isMatch`, `isMatchWith`, `isNaN`, `isNative`, `isNil`, `isNonEmpty`, `isNull`, `isNumber`, `isObject`, `isObjectLike`, `isPlainObject`, `isRegExp`, `isSafeInteger`, `isSet`, `isString`, `isSymbol`, `isTypedArray`, `isUndefined`, `isWeakMap`, `isWeakSet`, `safeJsonParse`, `toArray`, `toFinite`, `toInteger`, `toLength`, `toNumber`, `toPlainObject`, `toSafeInteger`, `toString`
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

## Support `fast-toolkit`

Built and maintained by [**heXCXms**](https://github.com/heXCXms) ([msuthar.work@gmail.com](mailto:msuthar.work@gmail.com)) — creator of [VertexNG](https://github.com/heXCXms/VertexNG).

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
