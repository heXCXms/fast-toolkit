# fast-toolkit — Agent & Contributor Guidelines

This repository is **`fast-toolkit`**, a zero-dependency, TypeScript-first, high-performance JavaScript & TypeScript utility library licensed under MIT.

## Core Invariants (Always Enforce)
1. **Zero Dependencies:** Never add runtime `dependencies` or `devDependencies` to `package.json`. Build, test (`node --test`), benchmarking (`test/benchmark.mjs`), and size reporting (`scripts/build.mjs`) rely solely on Node built-ins.
2. **TypeScript Parity:** Source code lives in `src/*.ts` (compiled cleanly with Node's built-in `stripTypeScriptTypes` — zero compiler dependencies). Every public export in `src/*.ts` MUST have matching, strict TypeScript signatures in `types/index.d.ts` (and re-export via `src/index.ts`).
3. **Security First:**
   - Never use `eval()`, `new Function()`, or dynamic code-evaluating template compilers in `src/`.
   - All path/object-mutation utilities (`get`, `set`, `unset`, `merge`, `pick`, `omit`, `unflattenObject`, `fromPairs`, `zipObject`, `parseQuery`) MUST reject or skip `__proto__`, `constructor`, and `prototype` via `isSafeKey()`.
4. **Performance & Bundle Size:**
   - Prefer direct `for` loops, `Set`/`Map`, and precompiled module-level `RegExp` constants over intermediate `.map().filter()` allocations or runtime regex construction.
   - Keep `"sideEffects": false` intact and verify subpath exports (`./array`, `./async`, etc.) after edits.
5. **Documentation & Privacy Hygiene:**
   - Do not mention third-party competing library trademarks/names or personal email addresses in `README.md`, `package.json`, `LICENSE`, or `docs/`.
6. **Mandatory Verification Before Finishing Any Change:**
   - Run `npm test` (or `npm.cmd test` on Windows PowerShell) to rebuild `dist/` + `docs/cdn/` and pass all `node --test` suites.
   - Run `npm run bench` when changing hot-path implementations.

## Project Skills
Use the project-specific skills inside `.agent/skills/`:
- `add-utility-method` — adding a new utility function across `src/`, `types/`, `test/`, and `docs/index.html`
- `performance-and-security-audit` — auditing bundle size, benchmarks, and prototype-pollution safety
- `release-and-deploy` — bumping version, publishing to npm, pushing to GitHub, and deploying to Firebase Hosting (`fast-toolkit-docs`)
