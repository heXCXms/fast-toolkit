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

test('v1.1.0 Array, Collection, Object, String, Date, Number, and Util utilities', () => {
  // Array
  assert.deepEqual(ft.windowed([10, 20, 30, 40], 2), [[10, 20], [20, 30], [30, 40]]);
  assert.deepEqual(ft.windowed([1, 2, 3, 4], 2, 2), [[1, 2], [3, 4]]);
  assert.equal(ft.binarySearch([10, 20, 30, 40, 50], 40), 3);
  assert.equal(ft.binarySearch([10, 20, 30], 99), -1);

  // Collection
  const pivoted = ft.pivot(
    [
      { dept: 'eng', q: 'Q1', cost: 10 },
      { dept: 'eng', q: 'Q2', cost: 20 },
      { dept: 'eng', q: 'Q1', cost: 5 },
    ],
    'dept',
    'q',
    (items) => ft.sumBy(items, 'cost')
  );
  assert.deepEqual(pivoted, { eng: { Q1: 15, Q2: 20 } });

  // Object
  const original = { user: { name: 'Ada', score: 1 }, tags: ['ts'] };
  const next = ft.produce(original, (draft) => {
    draft.user.score += 9;
    draft.tags.push('fast');
  });
  assert.equal(original.user.score, 1);
  assert.deepEqual(original.tags, ['ts']);
  assert.equal(next.user.score, 10);
  assert.deepEqual(next.tags, ['ts', 'fast']);

  assert.deepEqual(ft.redact({ user: 'heXCXms', auth: { token: 'abc', password: 'pw' } }), {
    user: 'heXCXms',
    auth: { token: '[REDACTED]', password: '[REDACTED]' },
  });
  assert.equal(JSON.stringify(ft.sortKeys({ z: 1, a: { d: 4, b: 2 } })), '{"a":{"b":2,"d":4},"z":1}');
  assert.deepEqual(ft.renameKeys({ first_name: 'Ada', age: 30 }, { first_name: 'firstName' }), {
    firstName: 'Ada',
    age: 30,
  });
  assert.equal(({}).polluted, undefined);

  // String & CSV
  assert.equal(ft.interpolate('Hello {{user.name}}, plan: {{plan}}', { user: { name: 'Ada' }, plan: 'Pro' }), 'Hello Ada, plan: Pro');
  assert.equal(ft.interpolate('No {{__proto__.polluted}} leak', {}), 'No  leak');
  const fm = ft.fuzzyMatch('ftk', 'fast-toolkit');
  assert.equal(fm.matched, true);
  assert.equal(fm.score > 0, true);
  assert.equal(ft.fuzzyMatch('xyz', 'fast-toolkit').matched, false);
  assert.equal(ft.stripAnsi('\x1b[32mPASS\x1b[0m'), 'PASS');

  const csvText = ft.toCsv([
    { name: 'Ada, L.', role: 'admin' },
    { name: 'Linus', role: 'dev' },
  ]);
  assert.equal(csvText, 'name,role\n"Ada, L.",admin\nLinus,dev');
  assert.deepEqual(ft.parseCsv(csvText), [
    { name: 'Ada, L.', role: 'admin' },
    { name: 'Linus', role: 'dev' },
  ]);

  // Date, Number, Util, Signal
  const twoHoursAgo = Date.now() - 2 * 3600 * 1000;
  assert.equal(ft.relativeTime(twoHoursAgo), '2 hours ago');
  assert.equal(ft.formatCurrency(1250.5, 'USD', 'en-US'), '$1,250.50');
  assert.match(ft.uuid(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

  let lazyRan = false;
  assert.equal(
    ft.coalesce(null, undefined, '', () => {
      lazyRan = true;
      return 'fallback';
    }, 'never'),
    'fallback'
  );
  assert.equal(lazyRan, true);

  const bus = ft.createEmitter();
  const seen = [];
  const off = bus.on('save', (x) => seen.push(x));
  bus.once('save', (x) => seen.push(x * 10));
  bus.emit('save', 4);
  off();
  bus.emit('save', 5);
  assert.deepEqual(seen, [4, 40]);

  const sig = ft.createSignal(1);
  const sigLog = [];
  const stop = sig.subscribe((v) => sigLog.push(v));
  sig.update((n) => n + 2);
  sig.set(3); // no-op when equal
  stop();
  sig.set(10);
  assert.deepEqual(sigLog, [3]);
  assert.equal(sig.get(), 10);
});

test('v1.1.0 Async & Concurrency utilities (poll, pFilter, createQueue, circuitBreaker, batchAsync, rateLimit)', async () => {
  let step = 0;
  const polled = await ft.poll(
    () => ({ count: ++step, ready: step >= 3 }),
    (r) => r.ready,
    { interval: 5, maxAttempts: 5 }
  );
  assert.equal(polled.count, 3);

  const evens = await ft.pFilter([1, 2, 3, 4, 5], async (n) => {
    await ft.sleep(3);
    return n % 2 === 0;
  }, { concurrency: 2 });
  assert.deepEqual(evens, [2, 4]);

  const q = ft.createQueue({ concurrency: 2 });
  let peak = 0;
  let active = 0;
  const qRes = await Promise.all(
    [1, 2, 3, 4].map((n) =>
      q.add(async () => {
        active++;
        if (active > peak) peak = active;
        await ft.sleep(10);
        active--;
        return n * 2;
      })
    )
  );
  assert.equal(peak <= 2, true);
  assert.deepEqual(qRes, [2, 4, 6, 8]);

  let failCount = 0;
  const guarded = ft.circuitBreaker(async (shouldFail) => {
    if (shouldFail) {
      failCount++;
      throw new Error('down');
    }
    return 'healthy';
  }, { failureThreshold: 2, cooldownMs: 30 });

  await assert.rejects(() => guarded(true), /down/);
  await assert.rejects(() => guarded(true), /down/);
  assert.equal(guarded.getState(), 'OPEN');
  await assert.rejects(() => guarded(false), /Circuit is OPEN/);
  assert.equal(failCount, 2);
  await ft.sleep(35);
  assert.equal(await guarded(false), 'healthy');
  assert.equal(guarded.getState(), 'CLOSED');

  let batchCalls = 0;
  const load = ft.batchAsync(async (ids) => {
    batchCalls++;
    return ids.map((id) => `user:${id}`);
  }, { wait: 10 });
  const batched = await Promise.all([load(1), load(2), load(3)]);
  assert.equal(batchCalls, 1);
  assert.deepEqual(batched, ['user:1', 'user:2', 'user:3']);

  const limited = ft.rateLimit(async (v) => v, { limit: 2, interval: 25 });
  const t0 = Date.now();
  const rlRes = await Promise.all([limited('a'), limited('b'), limited('c')]);
  assert.deepEqual(rlRes, ['a', 'b', 'c']);
  assert.equal(Date.now() - t0 >= 15, true);
});

test('v1.2.0 Image, Base64, DataURL, Binary Headers & Codec utilities', async () => {
  // Minimal valid 1x1 transparent PNG
  const pngB64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  assert.equal(ft.detectImageFormat(pngB64), 'png');
  assert.equal(ft.isImage(pngB64), true);
  assert.equal(ft.isImage(pngB64, ['jpeg']), false);
  assert.deepEqual(ft.getImageDimensions(pngB64), { format: 'png', width: 1, height: 1 });

  // JPEG SOF0 header (width=320, height=240)
  const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0xf0, 0x01, 0x40, 0x03]);
  assert.equal(ft.detectImageFormat(jpegBytes), 'jpeg');
  assert.deepEqual(ft.getImageDimensions(jpegBytes), { format: 'jpeg', width: 320, height: 240 });

  // GIF89a header (width=16, height=32)
  const gifBytes = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x10, 0x00, 0x20, 0x00]);
  assert.equal(ft.detectImageFormat(gifBytes), 'gif');
  assert.deepEqual(ft.getImageDimensions(gifBytes), { format: 'gif', width: 16, height: 32 });

  // HEIC ftyp header
  const heicBytes = new Uint8Array([
    0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63,
    0x00, 0x00, 0x00, 0x00, 0x6d, 0x69, 0x66, 0x31, 0x68, 0x65, 0x69, 0x63,
  ]);
  assert.equal(ft.detectImageFormat(heicBytes), 'heic');
  assert.equal(ft.isHeic(heicBytes), true);
  assert.equal(ft.isHeic(pngB64), false);

  // SVG detection
  assert.equal(ft.detectImageFormat('<svg xmlns="http://www.w3.org/2000/svg"></svg>'), 'svg');

  // Base64 / Base64Url / DataURL / Blob roundtrips
  const b64Text = ft.toBase64('Hello fast-toolkit 🚀');
  assert.equal(new TextDecoder().decode(ft.fromBase64(b64Text)), 'Hello fast-toolkit 🚀');

  const b64Url = ft.base64UrlEncode('{"sub":"123","role":"admin"}');
  assert.equal(b64Url.includes('='), false);
  assert.equal(ft.base64UrlDecode(b64Url), '{"sub":"123","role":"admin"}');

  const dataUrl = ft.toDataUrl(pngB64);
  assert.equal(dataUrl.startsWith('data:image/png;base64,'), true);
  const parsed = ft.parseDataUrl(dataUrl);
  assert.equal(parsed.mimeType, 'image/png');
  assert.equal(parsed.isBase64, true);

  const blob = ft.base64ToBlob(pngB64);
  assert.equal(blob.type, 'image/png');
  const backDataUrl = await ft.imageToBase64(blob, true);
  assert.equal(backDataUrl.startsWith('data:image/png;base64,'), true);

  // HEIC without native codec or decoder throws UnsupportedCodecError clearly
  await assert.rejects(() => ft.heicToJpg(heicBytes), (err) => err.name === 'UnsupportedCodecError');
});

test('v1.2.0 Crypto, JWT, URL validation, Cache, Stopwatch & singleFlight', async () => {
  const hash = await ft.sha256('fast-toolkit');
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.equal(hash, await ft.sha256('fast-toolkit'));

  const header = ft.base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = ft.base64UrlEncode(JSON.stringify({ sub: 'u_1', exp: Math.floor(Date.now() / 1000) + 3600 }));
  const jwt = ft.parseJwt(`${header}.${payload}.sig`);
  assert.equal(jwt.header.alg, 'HS256');
  assert.equal(jwt.payload.sub, 'u_1');
  assert.equal(jwt.isExpired, false);
  assert.equal(ft.parseJwt('invalid.token'), null);

  assert.equal(ft.isValidUrl('https://fast-toolkit-docs.web.app/'), true);
  assert.equal(ft.isValidUrl('javascript:alert(1)'), false);
  assert.equal(ft.isValidUrl('not a url'), false);

  const cache = ft.createCache({ ttl: 40, maxSize: 2 });
  cache.set('a', 1);
  cache.set('b', 2);
  assert.equal(cache.get('a'), 1); // refreshes 'a'
  cache.set('c', 3); // evicts 'b'
  assert.equal(cache.get('b'), undefined);
  assert.equal(cache.get('a'), 1);
  await ft.sleep(45);
  assert.equal(cache.get('a'), undefined);

  const sw = ft.stopwatch();
  await ft.sleep(15);
  assert.equal(sw.elapsedMs() >= 10, true);
  assert.equal(typeof sw.lap(), 'number');
  sw.reset();

  let execCount = 0;
  const deduped = ft.singleFlight(async (key) => {
    execCount++;
    await ft.sleep(15);
    return `res:${key}`;
  });
  const sfResults = await Promise.all([deduped('me'), deduped('me'), deduped('me')]);
  assert.equal(execCount, 1);
  assert.deepEqual(sfResults, ['res:me', 'res:me', 'res:me']);
});

test('v1.2.0 Modern Intl, Async, Set & Measurement utilities', async () => {
  // Intl.Segmenter graphemes & words
  assert.deepEqual(ft.graphemes('👨‍👩‍👧‍👦👍🏽ok'), ['👨‍👩‍👧‍👦', '👍🏽', 'o', 'k']);
  assert.deepEqual(ft.segmentWords('Hello, fast-toolkit!'), ['Hello', 'fast', 'toolkit']);
  assert.equal(ft.formatList(['Ada', 'Linus', 'Grace']), 'Ada, Linus, and Grace');
  assert.equal(ft.pluralize(1, 'file'), '1 file');
  assert.equal(ft.pluralize(5, 'file'), '5 files');
  assert.equal(ft.formatNumber(1250000, 'en-US', { notation: 'compact' }), '1.3M');

  // Set union
  const unionSet = ft.setUnion(new Set([1, 2]), [2, 3], new Set([3, 4]));
  assert.deepEqual(Array.from(unionSet), [1, 2, 3, 4]);

  // withResolvers, withTimeoutSignal, pSettled, measureAsync
  const def = ft.withResolvers();
  setTimeout(() => def.resolve('done'), 10);
  assert.equal(await def.promise, 'done');

  const sig = ft.withTimeoutSignal(30);
  assert.equal(sig.aborted, false);
  await ft.sleep(45);
  assert.equal(sig.aborted, true);

  const settled = await ft.pSettled([1, 2, 3], async (n) => {
    if (n === 2) throw new Error('skip-2');
    return n * 10;
  }, { concurrency: 2 });
  assert.deepEqual(settled.fulfilled, [10, 30]);
  assert.equal(settled.rejected.length, 1);

  const timed = await ft.measureAsync(async () => {
    await ft.sleep(10);
    return 'ok';
  });
  assert.equal(timed.result, 'ok');
  assert.equal(timed.durationMs >= 5, true);
});

test('v1.2.0 Crypto & CompressionStream utilities', async () => {
  const sig = await ft.hmacSha256('webhook-body', 'top-secret', 'base64url');
  assert.equal(await ft.verifyHmac('webhook-body', sig, 'top-secret', 'base64url'), true);
  assert.equal(await ft.verifyHmac('tampered-body', sig, 'top-secret', 'base64url'), false);

  const sealed = await ft.encryptText('secret-api-key', 'strong-pass');
  assert.equal(sealed.startsWith('v1.'), true);
  assert.equal(await ft.decryptText(sealed, 'strong-pass'), 'secret-api-key');

  const h1 = await ft.hashObject({ b: 2, a: { y: 20, x: 10 } });
  const h2 = await ft.hashObject({ a: { x: 10, y: 20 }, b: 2 });
  assert.equal(h1, h2);
  assert.match(ft.randomToken(16), /^[A-Za-z0-9_-]{16}$/);

  const longText = 'fast-toolkit compression '.repeat(40);
  const gzipped = await ft.compressText(longText, { format: 'gzip', output: 'base64' });
  assert.equal(typeof gzipped, 'string');
  assert.equal(gzipped.length < longText.length, true);
  assert.equal(await ft.decompressText(gzipped, { format: 'gzip' }), longText);

  const stream = new ReadableStream({
    start(c) {
      c.enqueue(new TextEncoder().encode('chunk-1 '));
      c.enqueue(new TextEncoder().encode('chunk-2'));
      c.close();
    },
  });
  assert.equal(await ft.streamToText(stream), 'chunk-1 chunk-2');
});

test('v1.2.0 HTML Template Toast & Resilient API Client (cache, retry, dedupe, errorToast)', async () => {
  // HTML template rendering with XSS protection
  const html = ft.renderHtmlTemplate(
    '<div class="toast"><strong>{{status}}</strong>: {{message}}<script>alert(1)</script></div>',
    { status: 503, message: '<img src=x onerror=alert(1)>' }
  );
  assert.equal(html.includes('<script>'), false);
  assert.equal(html.includes('&lt;img src=x onerror=alert(1)&gt;'), true);
  assert.equal(html.includes('<strong>503</strong>'), true);

  // Toast via htmlUrl mock fetch + SSR onRender inspection
  let renderedEvent = null;
  const mockTplFetch = async (url) =>
    new Response(`<aside data-pos="{{pos}}"><h3>{{title}}</h3><p>{{message}}</p></aside>`, {
      status: 200,
      headers: { 'content-type': 'text/html' },
    });
  const handle = await ft.showToast({
    htmlUrl: '/templates/error-toast.html',
    position: 'bottom-left',
    data: { pos: 'bottom-left', title: 'Server Down', message: 'Retry in 5s' },
    fetchImpl: mockTplFetch,
    onRender: (info) => {
      renderedEvent = info;
    },
  });
  assert.equal(handle.position, 'bottom-left');
  assert.equal(renderedEvent.html.includes('<h3>Server Down</h3>'), true);
  handle.close();

  // Resilient API Client: retry, TTL cache, dedupe, and automatic errorToast
  let networkCalls = 0;
  const mockApiFetch = async (url) => {
    networkCalls++;
    if (String(url).includes('/flaky') && networkCalls === 1) {
      return new Response(JSON.stringify({ message: 'Temporary overload' }), {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'content-type': 'application/json' },
      });
    }
    if (String(url).includes('/fail')) {
      return new Response(JSON.stringify({ message: 'Invalid token' }), {
        status: 401,
        statusText: 'Unauthorized',
        headers: { 'content-type': 'application/json' },
      });
    }
    await ft.sleep(10);
    return new Response(JSON.stringify({ ok: true, url }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  let errorToastOutput = null;
  const api = ft.createApiClient({
    baseUrl: 'https://api.example.com',
    cacheTtl: 5000,
    retry: { attempts: 2, delay: 5 },
    fetchImpl: mockApiFetch,
    errorToast: {
      position: 'bottom-right',
      html: '<div class="err-card"><b>{{status}}</b> {{method}} {{url}} — {{message}} ({{customTag}})</div>',
      data: { customTag: 'OPS' },
      onRender: (info) => {
        errorToastOutput = info;
      },
    },
  });

  // 1) Retries 503 once and succeeds
  const flakyRes = await api.get('/flaky');
  assert.equal(flakyRes.ok, true);
  assert.equal(networkCalls, 2);

  // 2) Second GET hits cache (no new fetch)
  const cachedRes = await api.requestWithMeta('/flaky');
  assert.equal(cachedRes.fromCache, true);
  assert.equal(networkCalls, 2);

  // 3) Concurrent GETs deduplicated to 1 network request
  const [p1, p2, p3] = await Promise.all([api.get('/users'), api.get('/users'), api.get('/users')]);
  assert.equal(p1.ok, true);
  assert.equal(p2.ok, true);
  assert.equal(p3.ok, true);
  assert.equal(networkCalls, 3);

  // 4) Error does NOT retry 401 and automatically renders errorToast with dynamic JSON data
  await assert.rejects(() => api.get('/fail'), (err) => err instanceof ft.ApiError && err.status === 401);
  assert.equal(errorToastOutput.position, 'bottom-right');
  assert.equal(errorToastOutput.html.includes('<b>401</b> GET https://api.example.com/fail — Invalid token (OPS)'), true);
  ft.clearToasts();

  // Route matching & safe clipboard/broadcast in Node
  const match = ft.matchUrlPattern('/users/:id/posts/:postId', '/users/42/posts/7');
  assert.equal(match.matched, true);
  assert.deepEqual(match.params, { id: '42', postId: '7' });
  assert.equal(await ft.readClipboard(), null);
});

test('v1.2.0 Edge, Auth, StreamLines, Storage, Cookies & FormData (400-export suite)', async () => {
  // ensureError & maskEmail
  const existingErr = new Error('original');
  assert.equal(ft.ensureError(existingErr), existingErr);
  assert.equal(ft.ensureError('oops').message, 'oops');
  assert.equal(ft.ensureError({ code: 42 }).message, '{"code":42}');
  assert.equal(ft.maskEmail('alex.dev@example.com'), 'al*****v@example.com');
  assert.equal(ft.maskEmail('ab@example.com'), 'a*@example.com');

  // verifyJwt (sign with hmacSha256 & verify + check tampering/expiry)
  const jwtHdr = ft.base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const jwtPay = ft.base64UrlEncode(JSON.stringify({ sub: 'u_9', role: 'admin', exp: Math.floor(Date.now() / 1000) + 600 }));
  const jwtSig = await ft.hmacSha256(`${jwtHdr}.${jwtPay}`, 'jwt-secret', 'base64url');
  const validRes = await ft.verifyJwt(`${jwtHdr}.${jwtPay}.${jwtSig}`, 'jwt-secret');
  assert.equal(validRes.valid, true);
  assert.equal(validRes.expired, false);
  assert.equal(validRes.payload.sub, 'u_9');

  const badRes = await ft.verifyJwt(`${jwtHdr}.${jwtPay}.wrongsig`, 'jwt-secret');
  assert.equal(badRes.valid, false);
  assert.equal(badRes.reason, 'INVALID_SIGNATURE');

  const expPay = ft.base64UrlEncode(JSON.stringify({ sub: 'u_9', exp: Math.floor(Date.now() / 1000) - 60 }));
  const expSig = await ft.hmacSha256(`${jwtHdr}.${expPay}`, 'jwt-secret', 'base64url');
  const expRes = await ft.verifyJwt(`${jwtHdr}.${expPay}.${expSig}`, 'jwt-secret');
  assert.equal(expRes.valid, false);
  assert.equal(expRes.expired, true);
  assert.equal(expRes.reason, 'TOKEN_EXPIRED');

  // streamLines async generator
  const lineStream = new ReadableStream({
    start(c) {
      c.enqueue(new TextEncoder().encode('data: 1\n'));
      c.enqueue(new TextEncoder().encode('data: 2\r\ndata: 3'));
      c.close();
    },
  });
  const collected = [];
  for await (const line of ft.streamLines(lineStream)) collected.push(line);
  assert.deepEqual(collected, ['data: 1', 'data: 2', 'data: 3']);

  // createStorage (SSR memory fallback + TTL expiration + keys/clear)
  const store = ft.createStorage('app_test');
  store.set('theme', 'midnight-indigo');
  assert.equal(store.get('theme'), 'midnight-indigo');
  assert.equal(store.has('theme'), true);
  store.set('ephemeral', 123, 25);
  assert.deepEqual(store.keys().sort(), ['ephemeral', 'theme']);
  await ft.sleep(35);
  assert.equal(store.get('ephemeral'), undefined);
  store.clear();
  assert.deepEqual(store.keys(), []);

  // objectToFormData -> formToObject roundtrip & prototype-pollution resistance
  const fd = ft.objectToFormData({ user: { name: 'Ada', active: true }, score: 99, tags: ['ts', 'api'] });
  const parsedForm = ft.formToObject(fd, { coerce: true });
  assert.deepEqual(parsedForm, { user: { name: 'Ada', active: true }, score: 99, tags: ['ts', 'api'] });
  const unsafeParsed = ft.formToObject([['__proto__.polluted', 'yes'], ['ok', '1']], { coerce: true });
  assert.equal(({}).polluted, undefined);
  assert.equal(unsafeParsed.ok, 1);

  // parseCookies & serializeCookie + SSR downloadFile guard
  const cookieHeader = ft.serializeCookie('sid', 'tok/123', {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    maxAge: 3600,
    path: '/',
  });
  assert.equal(cookieHeader.includes('HttpOnly'), true);
  assert.equal(cookieHeader.includes('SameSite=Strict'), true);
  assert.deepEqual(ft.parseCookies('sid=tok%2F123; prefs="dark"'), { sid: 'tok/123', prefs: 'dark' });
  assert.equal(ft.downloadFile('hello', 'note.txt'), false);
});
