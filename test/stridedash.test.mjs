import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

import sd, * as esm from '../dist/index.js';
import * as esmBundle from '../dist/stridedash.bundle.js';
import { chunk as subpathChunk } from '../dist/array.js';
import { retry as subpathRetry } from '../dist/async.js';

const require = createRequire(import.meta.url);
const cjs = require('../dist/stridedash.cjs');

test('ESM, Bundle, Subpath, and CJS exports match', () => {
  assert.equal(esm.VERSION, '1.0.0');
  assert.equal(sd.VERSION, '1.0.0');
  assert.equal(esmBundle.VERSION, '1.0.0');
  assert.equal(cjs.VERSION, '1.0.0');
  assert.deepEqual(subpathChunk([1, 2, 3, 4], 2), [[1, 2], [3, 4]]);
  assert.equal(typeof subpathRetry, 'function');
  assert.deepEqual(cjs.chunk([1, 2, 3], 2), [[1, 2], [3]]);

  const browserCode = fs.readFileSync(path.resolve(import.meta.dirname, '../dist/stridedash.browser.js'), 'utf8');
  const ctx = { window: {}, globalThis: null, setTimeout, clearTimeout, Date, Math, Object, Array, Map, Set, WeakMap, RegExp, Error, Promise, URLSearchParams };
  ctx.globalThis = ctx;
  vm.runInNewContext(browserCode, ctx);
  assert.equal(ctx.StrideDash.VERSION, '1.0.0');
  assert.deepEqual(Array.from(ctx._sd.chunk([1, 2, 3, 4], 2), (sub) => Array.from(sub)), [[1, 2], [3, 4]]);
});

test('Array methods (Lodash-compatible + modern immutable)', () => {
  assert.deepEqual(sd.chunk(['a', 'b', 'c', 'd'], 2), [['a', 'b'], ['c', 'd']]);
  assert.deepEqual(sd.compact([0, 1, false, 2, '', 3, null, undefined]), [1, 2, 3]);
  assert.deepEqual(sd.difference([2, 1], [2, 3]), [1]);
  assert.deepEqual(sd.differenceBy([{ x: 2 }, { x: 1 }], [{ x: 1 }], 'x'), [{ x: 2 }]);
  assert.deepEqual(sd.flattenDeep([1, [2, [3, [4]], 5]]), [1, 2, 3, 4, 5]);
  assert.deepEqual(sd.intersection([2, 1], [2, 3]), [2]);
  assert.deepEqual(sd.uniqBy([{ id: 1 }, { id: 2 }, { id: 1 }], 'id'), [{ id: 1 }, { id: 2 }]);
  assert.deepEqual(sd.zip(['a', 'b'], [1, 2], [true, false]), [['a', 1, true], ['b', 2, false]]);
  assert.deepEqual(sd.zipObject(['a', 'b'], [1, 2]), { a: 1, b: 2 });

  // Unique immutable array helpers
  const base = ['angular', 'ts'];
  assert.deepEqual(sd.toggle(base, 'vite'), ['angular', 'ts', 'vite']);
  assert.deepEqual(sd.toggle(base, 'ts'), ['angular']);
  assert.deepEqual(base, ['angular', 'ts']);

  assert.deepEqual(sd.move(['a', 'b', 'c', 'd'], 0, 2), ['b', 'c', 'a', 'd']);
  assert.deepEqual(sd.insertAt([1, 3], 1, 2), [1, 2, 3]);
  assert.deepEqual(sd.removeAt([1, 2, 3], 1), [1, 3]);
  assert.deepEqual(sd.paginate([1, 2, 3, 4, 5], 2, 2), {
    items: [3, 4],
    page: 2,
    pageSize: 2,
    total: 5,
    totalPages: 3,
    hasNext: true,
    hasPrev: true,
  });
});

test('Collection methods', () => {
  const users = [
    { user: 'fred', age: 40, active: false },
    { user: 'barney', age: 36, active: true },
    { user: 'pebbles', age: 36, active: true },
  ];
  assert.deepEqual(sd.countBy([6.1, 4.2, 6.3], Math.floor), { '4': 1, '6': 2 });
  assert.equal(sd.find(users, { active: true }).user, 'barney');
  assert.deepEqual(Object.keys(sd.groupBy(users, 'age')), ['36', '40']);
  assert.equal(sd.keyBy(users, 'user').fred.age, 40);
  assert.deepEqual(sd.orderBy(users, ['age', 'user'], ['asc', 'desc']).map((u) => u.user), ['pebbles', 'barney', 'fred']);
  const [active, inactive] = sd.partition(users, 'active');
  assert.equal(active.length, 2);
  assert.equal(inactive.length, 1);

  const gMap = sd.groupMap(users, (u) => u.age);
  assert.equal(gMap.get(36).length, 2);
});

test('Object methods + diff, prune, flattenObject, unflattenObject, freezeDeep', () => {
  const obj = { a: [{ b: { c: 3 } }] };
  assert.equal(sd.get(obj, 'a[0].b.c'), 3);
  assert.equal(sd.get(obj, 'a[0].b.missing', 'fallback'), 'fallback');
  sd.set(obj, 'a[0].b.d', 4);
  assert.equal(obj.a[0].b.d, 4);
  assert.equal(sd.has(obj, 'a[0].b.d'), true);
  assert.equal(sd.unset(obj, 'a[0].b.d'), true);
  assert.equal(sd.has(obj, 'a[0].b.d'), false);

  assert.deepEqual(sd.pick({ a: 1, b: '2', c: 3 }, ['a', 'c']), { a: 1, c: 3 });
  assert.deepEqual(sd.omit({ a: 1, b: '2', c: 3 }, ['b']), { a: 1, c: 3 });
  assert.deepEqual(sd.merge({ a: { x: 1 } }, { a: { y: 2 } }), { a: { x: 1, y: 2 } });

  // Unique object methods
  assert.deepEqual(sd.diff({ a: 1, b: 2, c: { x: 1 } }, { a: 1, b: 3, c: { x: 2 }, d: 4 }), {
    added: { d: 4 },
    removed: {},
    changed: { b: { from: 2, to: 3 }, c: { added: {}, removed: {}, changed: { x: { from: 1, to: 2 } } } },
  });

  assert.deepEqual(sd.prune({ a: 1, b: '', c: null, d: undefined, e: { f: '', g: [] }, h: [null, 'ok'] }), {
    a: 1,
    h: ['ok'],
  });

  const flat = sd.flattenObject({ user: { name: 'heXCXms', links: { github: 'ok' } } });
  assert.deepEqual(flat, { 'user.name': 'heXCXms', 'user.links.github': 'ok' });
  assert.deepEqual(sd.unflattenObject(flat), { user: { name: 'heXCXms', links: { github: 'ok' } } });

  const frozen = sd.freezeDeep({ nested: { val: 1 } });
  assert.equal(Object.isFrozen(frozen.nested), true);
});

test('Security: prototype pollution resistance', () => {
  const target = {};
  sd.set(target, '__proto__.polluted', true);
  sd.set(target, 'constructor.prototype.polluted', true);
  sd.set(target, ['__proto__', 'polluted'], true);
  sd.merge(target, JSON.parse('{"__proto__":{"polluted":true}}'));
  sd.unflattenObject({ '__proto__.polluted': true });
  sd.unset({}, ['__proto__', 'toString']);
  sd.omit({}, ['__proto__.toString']);
  assert.equal(({}).polluted, undefined);
  assert.equal(typeof ({}).toString, 'function');
});

test('String methods + slugify, mask, truncateWords, stripHtml, formatBytes', () => {
  assert.equal(sd.camelCase('__FOO_BAR__'), 'fooBar');
  assert.equal(sd.kebabCase('fooBarBaz'), 'foo-bar-baz');
  assert.equal(sd.snakeCase('Foo Bar'), 'foo_bar');
  assert.equal(sd.deburr('déjà vu'), 'deja vu');
  assert.equal(sd.escape('<script>'), '&lt;script&gt;');
  assert.equal(sd.unescape('&lt;script&gt;'), '<script>');

  // Unique string methods
  assert.equal(sd.slugify('  Hello, World! StrideDash 2026  '), 'hello-world-stridedash-2026');
  assert.equal(sd.mask('9876543210', { start: 2, end: 2 }), '98******10');
  assert.equal(sd.truncateWords('One two three four five', 3), 'One two three...');
  assert.equal(sd.stripHtml('<p>Hello <b>World</b></p>'), 'Hello World');
  assert.equal(sd.formatBytes(1536), '1.5 KB');
});

test('Lang methods (circular cloneDeep & isEqual + safeJsonParse)', () => {
  const a = { x: 1, date: new Date(1000), re: /abc/gi, map: new Map([['k', 1]]), set: new Set([1, 2]) };
  a.self = a;
  const cloned = sd.cloneDeep(a);
  assert.notEqual(cloned, a);
  assert.equal(cloned.self, cloned);
  assert.equal(sd.isEqual(a, cloned), true);
  assert.equal(sd.isEqual(NaN, NaN), true);
  assert.equal(sd.isEmpty({}), true);
  assert.equal(sd.isEmpty(new Set()), true);
  assert.equal(sd.isDefined(0), true);
  assert.equal(sd.isDefined(null), false);
  assert.equal(sd.isNonEmpty('   '), false);
  assert.deepEqual(sd.safeJsonParse('{"ok":true}', {}), { ok: true });
  assert.deepEqual(sd.safeJsonParse('{bad}', { fallback: 1 }), { fallback: 1 });
});

test('Function methods (debounce, throttle, curry, memoize TTL & LRU)', async () => {
  let calls = 0;
  const fn = sd.debounce((x) => {
    calls++;
    return x * 2;
  }, 25);
  fn(1);
  fn(2);
  await sd.sleep(45);
  assert.equal(calls, 1);

  const add3 = sd.curry((a, b, c) => a + b + c);
  assert.equal(add3(1)(2)(3), 6);

  let hits = 0;
  const mem = sd.memoize((x) => {
    hits++;
    return x * 10;
  }, { maxSize: 2, ttl: 50 });
  assert.equal(mem(1), 10);
  assert.equal(mem(1), 10);
  assert.equal(hits, 1);
  mem(2);
  mem(3); // evicts key 1
  mem(1);
  assert.equal(hits, 4);
});

test('Async utilities (retry, pMap, timeout, debounceAsync, tryCatch)', async () => {
  let attempt = 0;
  const res = await sd.retry(
    () => {
      attempt++;
      if (attempt < 3) throw new Error('flaky');
      return 'ok';
    },
    { attempts: 4, delay: 5, backoff: 1 }
  );
  assert.equal(res, 'ok');
  assert.equal(attempt, 3);

  const mapped = await sd.pMap([1, 2, 3, 4], async (n) => {
    await sd.sleep(5);
    return n * 2;
  }, { concurrency: 2 });
  assert.deepEqual(mapped, [2, 4, 6, 8]);

  await assert.rejects(() => sd.timeout(sd.sleep(50), 10), /Timed out/);

  const [err, val] = await sd.tryCatch(async () => 42);
  assert.equal(err, null);
  assert.equal(val, 42);

  const [err2, val2] = await sd.tryCatch(() => {
    throw new Error('boom');
  });
  assert.equal(err2.message, 'boom');
  assert.equal(val2, undefined);

  const asyncSearch = sd.debounceAsync(async (q) => `result:${q}`, 15);
  const [r1, r2] = await Promise.all([asyncSearch('a'), asyncSearch('ab')]);
  assert.equal(r1, 'result:ab');
  assert.equal(r2, 'result:ab');
});

test('Math, Number, Date, Util, and Seq methods', () => {
  assert.equal(sd.sum([1, 2, 3, 4]), 10);
  assert.equal(sd.median([10, 2, 4]), 4);
  assert.equal(sd.percent(25, 200), 12.5);
  assert.equal(sd.clamp(15, 0, 10), 10);
  assert.equal(sd.inRange(3, 2, 4), true);
  assert.equal(sd.formatDuration(135000), '2m 15s');
  assert.deepEqual(sd.range(0, 10, 2), [0, 2, 4, 6, 8]);
  assert.deepEqual(sd.parseQuery('?a=1&b=2&b=3'), { a: '1', b: ['2', '3'] });
  assert.equal(sd.buildQuery({ a: 1, b: null, c: 'ok' }), 'a=1&c=ok');
  assert.throws(() => sd.invariant(false, 'bad state'), /bad state/);

  const piped = sd.pipe(
    [1, 2, 2, 3, 4],
    sd.uniq,
    (arr) => sd.chunk(arr, 2)
  );
  assert.deepEqual(piped, [[1, 2], [3, 4]]);
});
