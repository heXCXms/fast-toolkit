# fast-toolkit Engineering Rules

## Architecture & File Map
- `src/internal/helpers.ts` — Shared low-level helpers (`isSafeKey`, `toPath`, `baseGet`, `baseSet`, `baseIsEqual`, `baseIsMatch`, `toIteratee`, `baseCloneDeep`). Reuse these instead of duplicating traversal or equality logic.
- `src/<category>.ts` — Domain TypeScript modules (`array`, `collection`, `object`, `string`, `lang`, `function`, `async`, `math`, `number`, `date`, `util`, `seq`).
- `src/index.ts` — Barrel re-exports + default namespace object (`ft`) + `VERSION`.
- `types/index.d.ts` — Strict TypeScript declarations shipped directly in the package.
- `scripts/build.mjs` — Zero-dependency TypeScript stripper/bundler generating ESM subpath files, CJS (`dist/fast-toolkit.cjs`), browser IIFE (`dist/fast-toolkit.browser.js`), and Firebase CDN copies (`docs/cdn/`).
- `test/fast-toolkit.test.mjs` — Unit tests verifying ESM, CJS, subpath, browser bundle, security, and async behavior.
- `test/benchmark.mjs` — Ops/sec micro-benchmark suite.
- `docs/index.html` & `examples/index.html` — Pure browser interactive playgrounds.

## Coding Standards
- Keep functions small, deterministic, and null/undefined-safe on invalid inputs where expected.
- Never mutate input arrays/objects unless the function is explicitly documented as in-place (`pull`, `remove`, `reverse`, `set`, `assign`, `merge`).
- Keep `VERSION` synchronized between `package.json` and `src/index.js` + `scripts/build.mjs`.
- Keep `.firebase/` ignored in `.gitignore`.
