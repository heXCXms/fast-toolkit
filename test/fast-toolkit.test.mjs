import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

import ft, * as esm from '../dist/index.js';
import * as esmBundle from '../dist/fast-toolkit.bundle.js';
import { chunk as subpathChunk } from '../dist/array.js';
import { retry as subpathRetry } from '../dist/async.js';

const require = createRequire(import.meta.url);
const cjs = require('../dist/fast-toolkit.cjs');
const pkg = require('../package.json');

test('ESM, Bundle, Subpath, and CJS exports match', () => {
  assert.equal(esm.VERSION, pkg.version);
  assert.equal(ft.VERSION, pkg.version);
  assert.equal(esmBundle.VERSION, pkg.version);
  assert.equal(cjs.VERSION, pkg.version);
  assert.deepEqual(subpathChunk([1, 2, 3, 4], 2), [[1, 2], [3, 4]]);
  assert.equal(typeof subpathRetry, 'function');
  assert.deepEqual(cjs.chunk([1, 2, 3], 2), [[1, 2], [3]]);

  const browserCode = fs.readFileSync(path.resolve(import.meta.dirname, '../dist/fast-toolkit.browser.js'), 'utf8');
  const ctx = { window: {}, globalThis: null, setTimeout, clearTimeout, Date, Math, Object, Array, Map, Set, WeakMap, RegExp, Error, Promise, URLSearchParams };
  ctx.globalThis = ctx;
  vm.runInNewContext(browserCode, ctx);
  assert.equal(ctx.FastToolkit.VERSION, pkg.version);
  assert.deepEqual(Array.from(ctx._ft.chunk([1, 2, 3, 4], 2), (sub) => Array.from(sub)), [[1, 2], [3, 4]]);
});

test('Array methods (core + modern immutable)', () => {
  assert.deepEqual(ft.chunk(['a', 'b', 'c', 'd'], 2), [['a', 'b'], ['c', 'd']]);
  assert.deepEqual(ft.compact([0, 1, false, 2, '', 3, null, undefined]), [1, 2, 3]);
  assert.deepEqual(ft.difference([2, 1], [2, 3]), [1]);
  assert.deepEqual(ft.differenceBy([{ x: 2 }, { x: 1 }], [{ x: 1 }], 'x'), [{ x: 2 }]);
  assert.deepEqual(ft.flattenDeep([1, [2, [3, [4]], 5]]), [1, 2, 3, 4, 5]);
  assert.deepEqual(ft.intersection([2, 1], [2, 3]), [2]);
  assert.deepEqual(ft.uniqBy([{ id: 1 }, { id: 2 }, { id: 1 }], 'id'), [{ id: 1 }, { id: 2 }]);
  assert.deepEqual(ft.zip(['a', 'b'], [1, 2], [true, false]), [['a', 1, true], ['b', 2, false]]);
  assert.deepEqual(ft.zipObject(['a', 'b'], [1, 2]), { a: 1, b: 2 });

  const base = ['angular', 'ts'];
  assert.deepEqual(ft.toggle(base, 'vite'), ['angular', 'ts', 'vite']);
  assert.deepEqual(ft.toggle(base, 'ts'), ['angular']);
  assert.deepEqual(base, ['angular', 'ts']);

  assert.deepEqual(ft.move(['a', 'b', 'c', 'd'], 0, 2), ['b', 'c', 'a', 'd']);
  assert.deepEqual(ft.insertAt([1, 3], 1, 2), [1, 2, 3]);
  assert.deepEqual(ft.removeAt([1, 2, 3], 1), [1, 3]);
  assert.deepEqual(ft.paginate([1, 2, 3, 4, 5], 2, 2), {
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
  assert.deepEqual(ft.countBy([6.1, 4.2, 6.3], Math.floor), { '4': 1, '6': 2 });
  assert.equal(ft.find(users, { active: true }).user, 'barney');
  assert.deepEqual(Object.keys(ft.groupBy(users, 'age')), ['36', '40']);
  assert.equal(ft.keyBy(users, 'user').fred.age, 40);
  assert.deepEqual(ft.orderBy(users, ['age', 'user'], ['asc', 'desc']).map((u) => u.user), ['pebbles', 'barney', 'fred']);
  const [active, inactive] = ft.partition(users, 'active');
  assert.equal(active.length, 2);
  assert.equal(inactive.length, 1);

  const gMap = ft.groupMap(users, (u) => u.age);
  assert.equal(gMap.get(36).length, 2);
});

test('Object methods + diff, prune, flattenObject, unflattenObject, freezeDeep', () => {
  const obj = { a: [{ b: { c: 3 } }] };
  assert.equal(ft.get(obj, 'a[0].b.c'), 3);
  assert.equal(ft.get(obj, 'a[0].b.missing', 'fallback'), 'fallback');
  ft.set(obj, 'a[0].b.d', 4);
  assert.equal(obj.a[0].b.d, 4);
  assert.equal(ft.has(obj, 'a[0].b.d'), true);
  assert.equal(ft.unset(obj, 'a[0].b.d'), true);
  assert.equal(ft.has(obj, 'a[0].b.d'), false);

  assert.deepEqual(ft.pick({ a: 1, b: '2', c: 3 }, ['a', 'c']), { a: 1, c: 3 });
  assert.deepEqual(ft.omit({ a: 1, b: '2', c: 3 }, ['b']), { a: 1, c: 3 });
  assert.deepEqual(ft.merge({ a: { x: 1 } }, { a: { y: 2 } }), { a: { x: 1, y: 2 } });

  assert.deepEqual(ft.diff({ a: 1, b: 2, c: { x: 1 } }, { a: 1, b: 3, c: { x: 2 }, d: 4 }), {
    added: { d: 4 },
    removed: {},
    changed: { b: { from: 2, to: 3 }, c: { added: {}, removed: {}, changed: { x: { from: 1, to: 2 } } } },
  });

  assert.deepEqual(ft.prune({ a: 1, b: '', c: null, d: undefined, e: { f: '', g: [] }, h: [null, 'ok'] }), {
    a: 1,
    h: ['ok'],
  });

  const flat = ft.flattenObject({ user: { name: 'heXCXms', links: { github: 'ok' } } });
  assert.deepEqual(flat, { 'user.name': 'heXCXms', 'user.links.github': 'ok' });
  assert.deepEqual(ft.unflattenObject(flat), { user: { name: 'heXCXms', links: { github: 'ok' } } });

  const frozen = ft.freezeDeep({ nested: { val: 1 } });
  assert.equal(Object.isFrozen(frozen.nested), true);
});

test('Security: prototype pollution resistance', () => {
  const target = {};
  ft.set(target, '__proto__.polluted', true);
  ft.set(target, 'constructor.prototype.polluted', true);
  ft.set(target, ['__proto__', 'polluted'], true);
  ft.merge(target, JSON.parse('{"__proto__":{"polluted":true}}'));
  ft.unflattenObject({ '__proto__.polluted': true });
  ft.unset({}, ['__proto__', 'toString']);
  ft.omit({}, ['__proto__.toString']);
  assert.equal(({}).polluted, undefined);
  assert.equal(typeof ({}).toString, 'function');
});

test('String methods + slugify, mask, truncateWords, stripHtml, formatBytes', () => {
  assert.equal(ft.camelCase('__FOO_BAR__'), 'fooBar');
  assert.equal(ft.kebabCase('fooBarBaz'), 'foo-bar-baz');
  assert.equal(ft.snakeCase('Foo Bar'), 'foo_bar');
  assert.equal(ft.deburr('déjà vu'), 'deja vu');
  assert.equal(ft.escape('<script>'), '&lt;script&gt;');
  assert.equal(ft.unescape('&lt;script&gt;'), '<script>');

  assert.equal(ft.slugify('  Hello, World! Fast Toolkit 2026  '), 'hello-world-fast-toolkit-2026');
  assert.equal(ft.mask('9876543210', { start: 2, end: 2 }), '98******10');
  assert.equal(ft.truncateWords('One two three four five', 3), 'One two three...');
  assert.equal(ft.stripHtml('<p>Hello <b>World</b></p>'), 'Hello World');
  assert.equal(ft.formatBytes(1536), '1.5 KB');
});

test('Lang methods (circular cloneDeep & isEqual + safeJsonParse)', () => {
  const a = { x: 1, date: new Date(1000), re: /abc/gi, map: new Map([['k', 1]]), set: new Set([1, 2]) };
  a.self = a;
  const cloned = ft.cloneDeep(a);
  assert.notEqual(cloned, a);
  assert.equal(cloned.self, cloned);
  assert.equal(ft.isEqual(a, cloned), true);
  assert.equal(ft.isEqual(NaN, NaN), true);
  assert.equal(ft.isEmpty({}), true);
  assert.equal(ft.isEmpty(new Set()), true);
  assert.equal(ft.isDefined(0), true);
  assert.equal(ft.isDefined(null), false);
  assert.equal(ft.isNonEmpty('   '), false);
  assert.deepEqual(ft.safeJsonParse('{"ok":true}', {}), { ok: true });
  assert.deepEqual(ft.safeJsonParse('{bad}', { fallback: 1 }), { fallback: 1 });
});

test('Function methods (debounce, throttle, curry, memoize TTL & LRU)', async () => {
  let calls = 0;
  const fn = ft.debounce((x) => {
    calls++;
    return x * 2;
  }, 25);
  fn(1);
  fn(2);
  await ft.sleep(45);
  assert.equal(calls, 1);

  const add3 = ft.curry((a, b, c) => a + b + c);
  assert.equal(add3(1)(2)(3), 6);

  let hits = 0;
  const mem = ft.memoize((x) => {
    hits++;
    return x * 10;
  }, { maxSize: 2, ttl: 50 });
  assert.equal(mem(1), 10);
  assert.equal(mem(1), 10);
  assert.equal(hits, 1);
  mem(2);
  mem(3);
  mem(1);
  assert.equal(hits, 4);
});

test('Async utilities (retry, pMap, timeout, debounceAsync, tryCatch)', async () => {
  let attempt = 0;
  const res = await ft.retry(
    () => {
      attempt++;
      if (attempt < 3) throw new Error('flaky');
      return 'ok';
    },
    { attempts: 4, delay: 5, backoff: 1 }
  );
  assert.equal(res, 'ok');
  assert.equal(attempt, 3);

  const mapped = await ft.pMap([1, 2, 3, 4], async (n) => {
    await ft.sleep(5);
    return n * 2;
  }, { concurrency: 2 });
  assert.deepEqual(mapped, [2, 4, 6, 8]);

  await assert.rejects(() => ft.timeout(ft.sleep(50), 10), /Timed out/);

  const [err, val] = await ft.tryCatch(async () => 42);
  assert.equal(err, null);
  assert.equal(val, 42);

  const [err2, val2] = await ft.tryCatch(() => {
    throw new Error('boom');
  });
  assert.equal(err2.message, 'boom');
  assert.equal(val2, undefined);

  const asyncSearch = ft.debounceAsync(async (q) => `result:${q}`, 15);
  const [r1, r2] = await Promise.all([asyncSearch('a'), asyncSearch('ab')]);
  assert.equal(r1, 'result:ab');
  assert.equal(r2, 'result:ab');
});

test('Math, Number, Date, Util, and Seq methods', () => {
  assert.equal(ft.sum([1, 2, 3, 4]), 10);
  assert.equal(ft.median([10, 2, 4]), 4);
  assert.equal(ft.percent(25, 200), 12.5);
  assert.equal(ft.clamp(15, 0, 10), 10);
  assert.equal(ft.inRange(3, 2, 4), true);
  assert.equal(ft.formatDuration(135000), '2m 15s');
  assert.deepEqual(ft.range(0, 10, 2), [0, 2, 4, 6, 8]);
  assert.deepEqual(ft.parseQuery('?a=1&b=2&b=3'), { a: '1', b: ['2', '3'] });
  assert.equal(ft.buildQuery({ a: 1, b: null, c: 'ok' }), 'a=1&c=ok');
  assert.throws(() => ft.invariant(false, 'bad state'), /bad state/);

  const piped = ft.pipe(
    [1, 2, 2, 3, 4],
    ft.uniq,
    (arr) => ft.chunk(arr, 2)
  );
  assert.deepEqual(piped, [[1, 2], [3, 4]]);
});
