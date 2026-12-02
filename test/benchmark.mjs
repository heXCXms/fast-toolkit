import { performance } from 'node:perf_hooks';
import sd from '../dist/index.js';

function bench(name, iterations, fn) {
  for (let i = 0; i < 200; i++) fn(); // warmup JIT
  const t0 = performance.now();
  for (let i = 0; i < iterations; i++) fn();
  const ms = performance.now() - t0;
  const ops = Math.round((iterations / ms) * 1000);
  console.log(`${name.padEnd(28)} ${ms.toFixed(2).padStart(8)} ms | ${ops.toLocaleString().padStart(12)} ops/sec`);
}

const arr1000 = Array.from({ length: 1000 }, (_, i) => i);
const users = Array.from({ length: 200 }, (_, i) => ({ id: i, role: i % 4 === 0 ? 'admin' : 'user', score: (i * 17) % 100 }));
const nested = { a: { b: { c: [1, 2, { d: 'hello' }] } }, tags: ['js', 'ts'] };
const nestedB = { a: { b: { c: [1, 2, { d: 'hello' }] } }, tags: ['js', 'ts'] };

console.log('\nStrideDash Micro-Benchmark (Node ' + process.version + ')');
console.log('===============================================================');
bench('chunk(1000, 10)', 20000, () => sd.chunk(arr1000, 10));
bench('uniqBy(200, "role")', 50000, () => sd.uniqBy(users, 'role'));
bench('groupBy(200, "role")', 20000, () => sd.groupBy(users, 'role'));
bench('orderBy(200, multi-key)', 5000, () => sd.orderBy(users, ['role', 'score'], ['asc', 'desc']));
bench('cloneDeep(nested)', 50000, () => sd.cloneDeep(nested));
bench('isEqual(nested, nestedB)', 50000, () => sd.isEqual(nested, nestedB));
bench('get(nested, "a.b.c[2].d")', 200000, () => sd.get(nested, 'a.b.c[2].d'));
bench('camelCase(str)', 100000, () => sd.camelCase('__stride_dash_fast_utils__'));
bench('slugify(str)', 100000, () => sd.slugify('  Hello, World! StrideDash 2026  '));
bench('prune(nested)', 50000, () => sd.prune({ a: 1, b: '', c: null, d: { e: '', f: [1, null] } }));
console.log('');
