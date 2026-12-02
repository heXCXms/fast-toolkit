import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'src');
const DTS = fs.readFileSync(path.join(ROOT, 'types', 'index.d.ts'), 'utf8');

function walkTs(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTs(full));
    else if (entry.name.endsWith('.ts')) out.push(full);
  }
  return out;
}

const tsFiles = walkTs(SRC);
for (const file of tsFiles) {
  const code = fs.readFileSync(file, 'utf8');
  stripTypeScriptTypes(code, { mode: 'strip' });
  if (/\beval\s*\(|\bnew\s+Function\s*\(/.test(code)) {
    throw new Error(`Unsafe dynamic evaluation found in ${path.relative(ROOT, file)}`);
  }
}

const mod = await import('../dist/index.js');
const dtsNames = new Set(
  [...DTS.matchAll(/export\s+(?:declare\s+)?(?:function|const|class)\s+([A-Za-z0-9_$]+)/g)].map((m) => m[1])
);
const runtimeNames = Object.keys(mod).filter((k) => k !== 'default');

const missingInDts = runtimeNames.filter((k) => !dtsNames.has(k));
const extraInDts = [...dtsNames].filter((k) => !runtimeNames.includes(k));

if (missingInDts.length || extraInDts.length) {
  throw new Error(
    `Type parity mismatch! Missing in types/index.d.ts: [${missingInDts.join(', ')}], Extra: [${extraInDts.join(', ')}]`
  );
}

console.log(`Type & security check passed: ${tsFiles.length} TS source files, ${runtimeNames.length} typed exports verified.`);
