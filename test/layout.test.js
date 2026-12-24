'use strict';
// Moving and resizing panels: nothing overlaps or gets lost, and only a layout that fits is read back.
const test = require('node:test');
const assert = require('node:assert/strict');
const makeLayout = require('../layout.js');

// the grid of the Hub, the first app that used these rules
const HUB = {
  W: 24, H: 18,
  USUAL: { cal: [0, 0, 24, 4], rooms: [0, 4, 6, 15], cams: [6, 4, 18, 15], screens: [18, 4, 24, 15], server: [0, 15, 3, 18], list: [3, 15, 10, 18], chores: [10, 15, 17, 18], buddy: [17, 15, 24, 18] },
  MIN: { cal: [10, 4], rooms: [5, 4], cams: [6, 5], screens: [6, 4], server: [3, 3], list: [5, 3], chores: [4, 3], buddy: [4, 2] },
};
const L = makeLayout(HUB), U = L.USUAL;

test('moving: panels slide along, same sizes swap', () => {
  let r = L.move(U, 'cal', 0, 14, 'list');
  assert.deepEqual([r.cal, r.rooms, r.list], [[0, 14, 24, 18], [0, 0, 6, 11], [3, 11, 10, 14]]);
  r = L.move(U, 'rooms', 18, 4, 'screens');
  assert.deepEqual([r.rooms, r.screens], [U.screens, U.rooms]);
  r = L.move(U, 'server', 6, 15, 'list');
  assert.deepEqual([r.server, r.list], [[7, 15, 10, 18], [0, 15, 7, 18]]);
});

test('resizing: neighbours give way to their smallest size, and follow back', () => {
  const r = L.pull(U, 'cams', 0, 2);
  assert.deepEqual([r.cams[0], r.rooms], [5, [0, 4, 5, 15]]);
  assert.deepEqual(L.pull(L.pull(U, 'cal', 3, 7), 'cal', 3, 4), U);
  assert.equal(L.pull(U, 'rooms', 2, 5).cams[0], 5);
});

test('taking a panel off and putting it back restores the layout', () => {
  for (const id in U) assert.deepEqual(L.show(L.hide(U, id), id, U[id]), U, id);
});

test('thousands of random changes never overlap, leave the screen or lose a panel', () => {
  let s = 7, l = L.copy(U), did = 0; const rnd = (k) => (s = (s * 16807) % 2147483647) % k, ids = Object.keys(U);
  for (let i = 0; i < 20000; i++) {
    const id = ids[rnd(ids.length)], k = rnd(10), n = Object.keys(l).length; let v = null, want = n;
    if (!l[id]) { v = L.show(l, id); want = n + 1; }
    else if (k < 5) v = L.move(l, id, rnd(24), rnd(18), Object.keys(l)[rnd(n)]);
    else if (k < 9) v = L.pull(l, id, rnd(4), rnd(25));
    else if (n > 3) { v = L.hide(l, id); want = n - 1; }
    if (v) { assert.ok(L.ok(v) && Object.keys(v).length === want, JSON.stringify([id, k, l, v])); did++; l = v; }
    if (i % 500 === 0) l = L.copy(U);
  }
  assert.ok(did > 5000);
});

test('unpack: only a layout that fits', () => {
  const good = L.pack(U);
  assert.deepEqual(L.unpack(good), { lay: U, was: {} });
  const bad = (id, p) => good.map(x => (x.id === id ? { ...x, ...p } : x));
  for (const x of [null, 'x', {}, [], good.map(p => ({ ...p, off: true })), bad('rooms', { at: [0, 0, 6, 11] }), bad('cal', { at: [0, 0, 24, 2] }), bad('cal', { at: [0, 0, 30, 4] }), bad('cal', { at: ['0', 0, 24, 4] }), bad('cal', { at: null })]) assert.equal(L.unpack(x), null, JSON.stringify(x));
  const r = L.unpack([...good.slice(0, 7), { id: 'constructor', at: [0, 0, 1, 1] }]);
  assert.ok(!r.lay.buddy && !Object.hasOwn(r.lay, 'constructor'));
});

test('a saved layout keeps a hidden panel hidden, in the same list as before', () => {
  const less = L.hide(U, 'buddy'), saved = L.pack(less, { buddy: U.buddy });
  assert.deepEqual(saved.map(p => p.id), Object.keys(U));
  assert.deepEqual(saved.at(-1), { id: 'buddy', at: U.buddy, off: true });
  assert.deepEqual(L.unpack(saved), { lay: less, was: { buddy: U.buddy } });
});

test('a panel that has no usual place can be shown, saved and read back', () => {
  const l = L.show(L.hide(U, 'rooms'), 'a:new', [0, 0, 6, 10]);
  assert.ok(L.ok(l) && l['a:new']);
  const known = [...Object.keys(U), 'a:new', 'a:off'];
  const was = { rooms: U.rooms, 'a:off': [0, 4, 6, 8] };
  assert.deepEqual(L.unpack(L.pack(l, was), known), { lay: l, was });
  assert.equal(L.show(U, 'a:new', [0, 0, 24, 18]), null); // nobody can give back that much, and nothing is free
});

test('a new panel with a too small old spot still gets its least size', () => {
  const T = makeLayout({ W: 24, H: 52, USUAL: {}, MIN: {} });
  const l = T.show({}, 'a:new', [0, 0, 2, 2]);
  assert.ok(l && T.ok(l), JSON.stringify(l));
});

test('unpack with one unknown id keeps the rest', () => {
  const saved = [...L.pack(U), { id: 'a:gone', at: [0, 0, 6, 6] }];
  assert.deepEqual(L.unpack(saved, Object.keys(U)), { lay: U, was: {} });
  const r = L.unpack(L.pack(U), Object.keys(U).filter(id => id !== 'buddy'));
  const { buddy, ...rest } = U;
  assert.deepEqual(r, { lay: rest, was: {} });
});

test('a tall grid with panels that come and go: thousands of random changes stay sound', () => {
  const USUAL = { day: [0, 0, 24, 8], list: [0, 8, 8, 24], next: [8, 8, 16, 24], note: [16, 8, 24, 24] };
  const MIN = { day: [10, 4], list: [5, 6] };
  const T = makeLayout({ W: 24, H: 52, USUAL, MIN });
  const spots = { ...USUAL, 'a:one': [0, 24, 6, 34], 'a:two': [6, 24, 12, 34], 'a:three': [12, 24, 24, 40] };
  const ids = Object.keys(spots), least = (id) => MIN[id] || [4, 4];
  let s = 11, l = T.copy(USUAL), was = {}, did = 0; const rnd = (k) => (s = (s * 16807) % 2147483647) % k;
  for (let i = 0; i < 4000; i++) {
    const id = ids[rnd(ids.length)], k = rnd(10), on = Object.keys(l); let v = null, want = on.length;
    if (!l[id]) { v = T.show(l, id, was[id] || spots[id]); want++; }
    else if (k < 5) v = T.move(l, id, rnd(24), rnd(52), on[rnd(on.length)]);
    else if (k < 9) v = T.pull(l, id, rnd(4), rnd(53));
    else if (on.length > 2) { v = T.hide(l, id); want--; }
    if (!v) continue;
    const at = JSON.stringify([i, id, k, l, v]), all = Object.entries(v);
    assert.ok(T.ok(v) && all.length === want, at);
    for (const [a, r] of all) {
      assert.ok(r[2] - r[0] >= least(a)[0] && r[3] - r[1] >= least(a)[1], at);
      for (const [b, q] of all) assert.ok(a === b || r[0] >= q[2] || q[0] >= r[2] || r[1] >= q[3] || q[1] >= r[3], at);
    }
    if (l[id] && !v[id]) was[id] = l[id];
    did++; l = v;
  }
  assert.ok(did > 1000, String(did));
});

test('as a plain script it joins BurrowUI, whether or not that is there yet', () => {
  const src = require('fs').readFileSync(require.resolve('../layout.js'), 'utf8'), vm = require('vm');
  for (const before of [undefined, { start: 1 }]) {
    const page = vm.createContext({ BurrowUI: before });
    vm.runInContext(src, page);
    assert.equal(typeof page.BurrowUI.makeLayout, 'function');
    assert.equal(page.BurrowUI.start, before?.start);
  }
});
