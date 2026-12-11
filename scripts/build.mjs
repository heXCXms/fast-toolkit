import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { stripTypeScriptTypes } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const DOCS = path.join(ROOT, 'docs');
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

const MODULES = [
  'internal/helpers.ts',
  'lang.ts',
  'array.ts',
  'collection.ts',
  'object.ts',
  'string.ts',
  'function.ts',
  'async.ts',
  'math.ts',
  'number.ts',
  'date.ts',
  'util.ts',
  'seq.ts',
  'media.ts',
  'crypto.ts',
  'stream.ts',
  'web.ts',
];

/**
 * Safe zero-dependency JS minifier: strips comments and redundant whitespace while
 * preserving strings, template literals, and regex literals cleanly.
 */
function compactJS(code) {
  let out = '';
  let i = 0;
  let state = 'code'; // code | sq | dq | tpl | line | block | regex
  let prevNonSpace = '';

  const canStartRegex = (ch) => !ch || '(=,:!&|?{};\n'.includes(ch);

  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1];

    if (state === 'code') {
      if (ch === '/' && next === '/') {
        state = 'line';
        i += 2;
        continue;
      }
      if (ch === '/' && next === '*') {
        state = 'block';
        i += 2;
        continue;
      }
      if (ch === "'") {
        state = 'sq';
        out += ch;
        i++;
        continue;
      }
      if (ch === '"') {
        state = 'dq';
        out += ch;
        i++;
        continue;
      }
      if (ch === '`') {
        state = 'tpl';
        out += ch;
        i++;
        continue;
      }
      if (ch === '/' && canStartRegex(prevNonSpace)) {
        state = 'regex';
        out += ch;
        i++;
        continue;
      }
      if (ch === '\r') {
        i++;
        continue;
      }
      if (ch === '\n') {
        if (out && !out.endsWith('\n')) out += '\n';
        i++;
        continue;
      }
      if (ch === ' ' || ch === '\t') {
        const last = out[out.length - 1];
        let j = i + 1;
        while (j < code.length && (code[j] === ' ' || code[j] === '\t')) j++;
        const upcoming = code[j] || '';
        const isWord = (c) => /[A-Za-z0-9_$]/.test(c);
        const needSpace =
          (isWord(last) && isWord(upcoming)) ||
          (last === '+' && upcoming === '+') ||
          (last === '-' && upcoming === '-') ||
          (last === '/' && upcoming === '/');
        if (needSpace && last !== '\n' && last !== ' ') out += ' ';
        i = j;
        continue;
      }
      out += ch;
      if (!/\s/.test(ch)) prevNonSpace = ch;
      i++;
    } else if (state === 'line') {
      if (ch === '\n') {
        state = 'code';
        if (out && !out.endsWith('\n')) out += '\n';
      }
      i++;
    } else if (state === 'block') {
      if (ch === '*' && next === '/') {
        state = 'code';
        i += 2;
      } else {
        i++;
      }
    } else if (state === 'sq' || state === 'dq' || state === 'tpl') {
      const quote = state === 'sq' ? "'" : state === 'dq' ? '"' : '`';
      out += ch;
      if (ch === '\\' && next !== undefined) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === quote) {
        state = 'code';
        prevNonSpace = quote;
      }
      i++;
    } else if (state === 'regex') {
      out += ch;
      if (ch === '\\' && next !== undefined) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '[') {
        i++;
        while (i < code.length && code[i] !== ']') {
          out += code[i];
          if (code[i] === '\\' && code[i + 1] !== undefined) {
            out += code[++i];
          }
          i++;
        }
        if (i < code.length) out += code[i++];
        continue;
      }
      if (ch === '/') {
        state = 'code';
        prevNonSpace = '/';
      }
      i++;
    }
  }

  return out
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');
}

function transpileTS(source) {
  const stripped = stripTypeScriptTypes(source, { mode: 'strip' });
  return stripped.replace(/(from\s*['"][^'"]+)\.ts(['"])/g, '$1.js$2');
}

function stripModuleDirectives(code) {
  return code
    .replace(/^import(?:\s+[\s\S]*?\s+|\s*\{[\s\S]*?\}\s*)from\s*['"][^'"]+['"];\s*$/gm, '')
    .replace(/^export\s*\{[^}]*\}\s*from\s*['"][^'"]+['"];\s*$/gm, '')
    .replace(/^export\s*\*\s*from\s*['"][^'"]+['"];\s*$/gm, '')
    .replace(/^export\s+(async\s+)?function(\s*\*?\s*)/gm, '$1function$2')
    .replace(/^export\s+(class)\s+/gm, '$1 ')
    .replace(/^export\s+(const|let|var)\s+/gm, '$1 ')
    .replace(/^export\s*\{[^}]*\};\s*$/gm, '');
}

function extractExports(code) {
  const names = new Set();
  for (const m of code.matchAll(/^export\s+(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)/gm)) names.add(m[1]);
  for (const m of code.matchAll(/^export\s+class\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1]);
  for (const m of code.matchAll(/^export\s+(?:const|let|var)\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1]);
  for (const m of code.matchAll(/^export\s+\{([^}]*)\}(?:\s*from\s*['"][^'"]+['"])?;/gm)) {
    for (const part of m[1].split(',')) {
      const cleaned = part.trim();
      if (!cleaned) continue;
      const asMatch = cleaned.match(/\S+\s+as\s+(\S+)/);
      names.add(asMatch ? asMatch[1] : cleaned);
    }
  }
  return Array.from(names);
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'internal'), { recursive: true });
fs.mkdirSync(DOCS, { recursive: true });

const stats = [];
const allExports = new Set(['VERSION']);
const bundleParts = [];

for (const rel of MODULES) {
  const srcPath = path.join(SRC, rel);
  const raw = fs.readFileSync(srcPath, 'utf8');
  const js = transpileTS(raw);
  const minified = compactJS(js);
  const outRel = rel.replace(/\.ts$/, '.js');
  fs.writeFileSync(path.join(DIST, outRel), minified + '\n');

  if (rel !== 'internal/helpers.ts') {
    for (const name of extractExports(js)) allExports.add(name);
    stats.push({
      module: rel.replace('.ts', ''),
      rawBytes: Buffer.byteLength(raw),
      minBytes: Buffer.byteLength(minified),
      gzipBytes: zlib.gzipSync(minified, { level: 9 }).length,
    });
  }
  bundleParts.push(stripModuleDirectives(minified));
}

const indexRaw = fs.readFileSync(path.join(SRC, 'index.ts'), 'utf8');
const indexMin = compactJS(transpileTS(indexRaw));
fs.writeFileSync(path.join(DIST, 'index.js'), indexMin + '\n');

const exportList = Array.from(allExports);
const coreBody = compactJS(
  `${bundleParts.join('\n')}\nconst VERSION = '${PKG.version}';\nconst ft = { ${exportList.join(', ')} };`
);

const esmBundle = `${coreBody}\nexport { ${exportList.join(', ')} };\nexport default ft;\n`;
const cjsBundle = `'use strict';\n${coreBody}\nmodule.exports = ft;\nmodule.exports.default = ft;\n`;
const browserBundle = `(function(g){'use strict';\n${coreBody}\ng.FastToolkit = ft;\ng._ft = ft;\n})(typeof globalThis!=='undefined'?globalThis:window);\n`;

new vm.Script(cjsBundle, { filename: 'fast-toolkit.cjs' });
new vm.Script(browserBundle, { filename: 'fast-toolkit.browser.js' });

fs.writeFileSync(path.join(DIST, 'fast-toolkit.bundle.js'), esmBundle);
fs.writeFileSync(path.join(DIST, 'fast-toolkit.min.js'), esmBundle);
fs.writeFileSync(path.join(DIST, 'fast-toolkit.cjs'), cjsBundle);
fs.writeFileSync(path.join(DIST, 'fast-toolkit.browser.js'), browserBundle);
fs.writeFileSync(path.join(DOCS, 'fast-toolkit.browser.js'), browserBundle);
fs.mkdirSync(path.join(DOCS, 'cdn'), { recursive: true });
fs.writeFileSync(path.join(DOCS, 'cdn', 'fast-toolkit.min.js'), browserBundle);
fs.writeFileSync(path.join(DOCS, 'cdn', 'fast-toolkit.esm.js'), esmBundle);

const totalMin = Buffer.byteLength(esmBundle);
const totalGzip = zlib.gzipSync(esmBundle, { level: 9 }).length;

if (process.argv.includes('--report') || !process.argv.includes('--quiet')) {
  console.log('\nfast-toolkit Build Summary');
  console.log('==========================');
  for (const s of stats) {
    console.log(
      `${s.module.padEnd(14)} raw: ${String(s.rawBytes).padStart(6)} B | min: ${String(s.minBytes).padStart(5)} B | gzip: ${String(s.gzipBytes).padStart(5)} B`
    );
  }
  console.log('------------------------');
  console.log(`Full Bundle    min: ${(totalMin / 1024).toFixed(2)} KB (${totalMin} B) | gzip: ${(totalGzip / 1024).toFixed(2)} KB (${totalGzip} B)`);
  console.log(`Legacy Baseline min: ~70.00 KB | gzip: ~24.00 KB`);
  console.log(`Savings (gzip) ~${Math.max(0, 100 - (totalGzip / (24 * 1024)) * 100).toFixed(1)}% smaller\n`);
}
