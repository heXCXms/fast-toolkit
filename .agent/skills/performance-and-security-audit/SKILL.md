---
name: performance-and-security-audit
description: >-
  Use this skill when optimizing fast-toolkit functions, checking gzip bundle
  budgets, auditing prototype-pollution safety, or reviewing code before release.
---

# Performance & Security Audit

## 1. Security Checklist
1. Scan `src/` for unsafe constructs (`eval`, `new Function`, dynamic `Function(`):
   - Zero occurrences allowed in `src/`.
2. Verify every dynamic object write/delete (`cur[k] = ...`, `delete cur[k]`, `out[k] = ...`) checks `isSafeKey(k)` (blocking `__proto__`, `constructor`, `prototype`).
3. Confirm `test/fast-toolkit.test.mjs` includes prototype-pollution tests for any newly added object/path/query utility.

## 2. Performance Checklist
1. Run `npm.cmd run bench` and compare ops/sec before and after edits.
2. Eliminate unnecessary intermediate array allocations (`arr.map().filter()`) in hot loops; prefer single-pass `for` loops and pre-sized arrays (`new Array(len)`).
3. Ensure regexes are compiled once at module scope, not inside function bodies.

## 3. Bundle Size & Syntax Verification
1. Run `npm.cmd run size` and verify per-module and full-bundle gzip sizes remain compact.
2. Validate inline `<script>` syntax in `docs/index.html` and `examples/index.html`:
   ```powershell
   node -e "const fs=require('fs'),vm=require('vm'); for(const f of ['docs/index.html','examples/index.html']){const h=fs.readFileSync(f,'utf8'); [...h.matchAll(/<script(?![^>]*src)(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)].forEach((m,i)=>new vm.Script(m[1],{filename:f+'#'+i})); console.log('OK:',f);}"
   ```
