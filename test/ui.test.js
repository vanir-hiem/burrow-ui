const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const rd = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = rd('burrow-ui.css').replace(/\/\*[\s\S]*?\*\//g, '').trim();
require('../burrow-ui.js'); require('../icons.js');
const UI = globalThis.BurrowUI;

// ---- the values a skin ends up with, on a light or a dark computer ----
const block = (sel) => { const i = css.indexOf(sel + '{'); assert.ok(i >= 0, sel); return css.slice(i + sel.length + 1, css.indexOf('}', i)); };
const pairs = (b) => Object.fromEntries([...b.matchAll(/([\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
function values(skin, os, set = {}) {
  const v = { ...pairs(block(':root')), ...(skin === 'classic' ? {} : pairs(block(`:root[data-bu-skin=${skin}]`))), ...set };
  const mode = v['color-scheme'] === 'light dark' ? os : v['color-scheme'];
  const read = (x) => {
    let m;
    if ((m = /^var\((--[\w-]+)(?:,(.+))?\)$/.exec(x))) return read(v[m[1]] || m[2]);
    if ((m = /^light-dark\(([^,]+),([^)]+)\)$/.exec(x))) return m[mode === 'light' ? 1 : 2];
    if ((m = /^color-mix\(in srgb,(.+) (\d+)%,transparent\)$/.exec(x))) return `rgba(${rgba(read(m[1])).slice(0, 3)},${m[2] / 100})`;
    return x;
  };
  return (name) => { const x = read(v['--bu-' + name]); assert.ok(x, `${skin}: ${name}`); return x; };
}
const rgba = (c) => { const m = /^rgba\((.+)\)$/.exec(c); return m ? m[1].split(',').map(Number) : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).concat(1); };
const over = (top, under) => { const [r, g, b, a] = rgba(top); return [r, g, b].map((v, i) => v * a + under[i] * (1 - a)); };
const lum = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

for (const skin of Object.keys(UI.SKINS)) for (const os of ['light', 'dark']) test(`words are readable (4.5:1) and marks visible (3:1) in ${skin}, computer set to ${os}`, () => {
  const v = values(skin, os), bad = [];
  // Glass is checked at its worst: over a pure white desktop
  const page = v('page').startsWith('linear') ? v('page').match(/#\w{6}/g).map((c) => over(c, [0, 0, 0])) : [over(v('page'), [255, 255, 255])];
  const check = (what, ink, bg, least = 4.5) => { const r = ratio(over(ink, bg), bg); if (r < least) bad.push(`${what} ${r.toFixed(2)}`); };
  for (const p of page) {
    for (const where of ['page', 'side', 'float', 'card']) {
      const bg = where === 'page' ? p : over(v(where), p), own = (name) => v((where === 'side' ? 'side-' : '') + name);
      for (const word of ['ink', 'muted', 'faint']) {
        check(`${word} on ${where}`, own(word), bg);
        for (const on of ['well', 'hover', ...(word === 'faint' ? [] : ['sel'])]) check(`${word} on ${on} on ${where}`, own(word), over(own(on), bg));
      }
      check('main button on ' + where, own('on'), over(own('main'), bg));
      for (const mark of ['here', 'ok', 'warn', 'bad', 'faint']) check(`${mark} mark on ${where}`, own(mark), bg, 3);
    }
    for (const s of ['ok', 'warn', 'bad']) check(s, v(s), over(v(s + '-bg'), p));
  }
  assert.deepEqual([...new Set(bad)], []);
});

test('every skin in the list has its values, and the other way round', () => {
  const inCss = new Set([...css.matchAll(/data-bu-skin=(\w+)/g)].map((m) => m[1]));
  assert.deepEqual([...inCss, 'classic'].sort(), Object.keys(UI.SKINS).sort());
});
test('Burrow and Daylight come first, and an unknown look gives Classic', () => {
  assert.deepEqual(Object.entries(UI.SKINS).slice(0, 3), [['burrow', 'Burrow'], ['daylight', 'Daylight'], ['classic', 'Burrow Classic']]);
  globalThis.document = { documentElement: { dataset: {} } };
  assert.equal(UI.setSkin('daylight'), 'daylight'); assert.equal(UI.setSkin('nope'), 'classic');
  delete globalThis.document;
});
test("the owner's thread colour wins in every look, in the side bar too", () => {
  for (const skin of Object.keys(UI.SKINS)) {
    const v = values(skin, 'dark', { '--bu-here-set': '#123456' });
    assert.deepEqual([v('here'), v('side-here')], ['#123456', '#123456'], skin);
  }
  assert.equal(values('notebook', 'light')('side-here'), '#ffd257');
});
test('the side bar hands every colour of its own to the parts inside it', () => {
  const bar = pairs(block('.bu-bar'));
  for (const name of Object.keys(pairs(block(':root')))) if (name.startsWith('--bu-side-')) assert.equal(bar[name.replace('side-', '')], `var(${name})`, name);
});
test('no look rounds anything into a pill', () => {
  for (const [, name, size] of css.matchAll(/(--bu-r(?:-\w+)*):([^;]+);/g)) assert.equal(size, '6px', name);
});
test('Glass is one sheet', () => assert.ok(!css.includes('radial-gradient')));
test('the fonts are in the package', () => {
  const fonts = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]);
  assert.equal(fonts.length, 4);
  for (const f of [...fonts, 'fonts/LICENSE-atkinson.txt', 'fonts/LICENSE-literata.txt']) assert.ok(fs.existsSync(path.join(__dirname, '..', f)), f);
  assert.ok(JSON.parse(rd('package.json')).files.includes('fonts/'));
});
test('an app can always overrule Burrow UI: every rule is in one layer, no !important', () => {
  assert.ok(css.startsWith('@layer burrow{') && !css.includes('!important'));
  let depth = 0;
  [...css].forEach((c, i) => { if (c === '{') depth++; if (c === '}' && !--depth) assert.equal(i, css.length - 1, 'a rule sits outside the layer'); });
  assert.equal(depth, 0);
});
test('parts name no colour of their own, so a skin can change all of them', () => {
  const parts = css.slice(css.indexOf('.bu-bar{'), css.indexOf('#bu-ring'));
  assert.equal(parts.match(/#[0-9a-f]{3,8}\b/gi), null);
});
test('the demo page only uses classes that exist', () => {
  for (const [, list] of rd('demo.html').matchAll(/class="([^"]+)"/g)) for (const c of list.split(' ')) if (c.startsWith('bu-')) assert.ok(css.includes('.' + c), c);
});
test('icons are plain shapes, and an unknown name says so', () => {
  assert.match(UI.icon('bell', 20), /^<svg viewBox="0 0 24 24" width="20"[^>]*aria-hidden="true"><path/);
  assert.throws(() => UI.icon('toString'), /no icon/);
  for (const n of UI.ICONS) assert.match(UI.icon(n), /^<svg [^>]+>(<(path|circle|line|polyline|polygon|rect)( [\w-]+="[^"<>]*")+\/>)+<\/svg>$/, n);
});
