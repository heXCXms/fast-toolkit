---
name: add-utility-method
description: >-
  Use this skill whenever adding a new utility function or enhancing an existing
  method in fast-toolkit. Ensures implementation, TypeScript declarations, unit
  tests, playground preset, and bundle rebuild stay synchronized.
---

# Add Utility Method to `fast-toolkit`

Follow these steps in order whenever adding a new utility function:

## 1. Implement in the Appropriate Module (`src/<category>.ts`)
- Choose the matching TypeScript module (`array.ts`, `collection.ts`, `object.ts`, `string.ts`, `lang.ts`, `function.ts`, `async.ts`, `math.ts`, `number.ts`, `date.ts`, `util.ts`, or `seq.ts`). Use erasable TypeScript syntax (interfaces, type aliases, parameter/return annotations, generics) compatible with Node's `stripTypeScriptTypes`.
- Reuse shared helpers from `src/internal/helpers.js` (`isSafeKey`, `toPath`, `toIteratee`, `baseGet`, `baseSet`, `baseIsEqual`, `baseCloneDeep`).
- Guard any dynamic property writes or key lookups with `isSafeKey(key)` to prevent prototype pollution.
- Hoist any `RegExp` literals to module scope so repeated calls do not recompile expressions.
- Use zero external dependencies.

## 2. Add Strict TypeScript Signatures (`types/index.d.ts`)
- Add full generic TypeScript function overloads/signatures under the matching category comment in `types/index.d.ts`.
- Avoid `any` where generics (`<T>`, `<T, R>`, `keyof T`, `NonNullable<T>`) provide accurate inference.

## 3. Add Unit Tests (`test/fast-toolkit.test.mjs`)
- Add assertions covering normal inputs, edge cases (`null`, `undefined`, empty inputs, negative indices), immutability guarantees, and security/pollution edge cases if handling keys or paths.

## 4. Add Interactive Playground Entry (`docs/index.html` & `examples/index.html`)
- Add a preset object `{ name, cat, isNew: true, desc, sig, args }` in `EXAMPLES` inside `docs/index.html` so users can test the new method live in the browser.

## 5. Build & Verify
Run from `d:\NEW\fast-toolkit` (use `npm.cmd` in Windows PowerShell):
```powershell
npm.cmd test
npm.cmd run bench
```
Confirm all tests pass, bundle size stays compact, and `dist/` + `docs/cdn/` are regenerated cleanly.
