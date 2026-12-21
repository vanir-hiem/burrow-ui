const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const rd = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = rd('burrow-ui.css').replace(/\/\*[\s\S]*?\*\//g, '').trim();
require('../burrow-ui.js'); require('../icons.js');
const UI = globalThis.BurrowUI;

// ---- the values a skin ends up with, on a light or a dark computer ----
const block = (sel) => { const i = css.indexOf(sel + '{'); assert.ok(i >= 0, sel); return css.slice(i + sel.length + 1, css.indexOf('}', i)); };
const pairs = (b) => Object.fromEntries([...b.matchAll(/([\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
function values(skin, os) {
  const v = { ...pairs(block(':root')), ...(skin === 'classic' ? {} : pairs(block(`:root[data-bu-skin=${skin}]`))) };
  const mode = v['color-scheme'] === 'light dark' ? os : v['color-scheme'];
  return (name) => {
    let x = v['--bu-' + name], m;
    while ((m = /^var\((--[\w-]+)\)$/.exec(x))) x = v[m[1]];
    if ((m = /^light-dark\(([^,]+),([^)]+)\)$/.exec(x))) x = m[mode === 'light' ? 1 : 2];
    assert.ok(x, `${skin}: ${name}`);
    return x;
  };
}
const rgba = (c) => { const m = /^rgba\((.+)\)$/.exec(c); return m ? m[1].split(',').map(Number) : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).concat(1); };
const over = (top, under) => { const [r, g, b, a] = rgba(top); return [r, g, b].map((v, i) => v * a + under[i] * (1 - a)); };
const lum = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

for (const skin of Object.keys(UI.SKINS)) for (const os of ['light', 'dark']) test(`words are readable (4.5:1) in ${skin}, computer set to ${os}`, () => {
  const v = values(skin, os), bad = [];
  // Glass is checked at its worst: over a pure white desktop
  const page = v('page').startsWith('linear') ? v('page').match(/#\w{6}/g).map((c) => over(c, [0, 0, 0])) : [over(v('page'), [255, 255, 255])];
  const check = (what, ink, bg) => { const r = ratio(over(ink, bg), bg); if (r < 4.5) bad.push(`${what} ${r.toFixed(2)}`); };
  for (const p of page) {
    const card = over(v('card'), p), side = over(v('side'), p), float = over(v('float'), p);
    for (const [where, bg] of Object.entries({ page: p, card, 'well on card': over(v('well'), card), float })) { check('ink on ' + where, v('ink'), bg); check('muted on ' + where, v('muted'), bg); }
    for (const [where, bg] of Object.entries({ page: p, card, float })) { check('main button on ' + where, v('on'), over(v('main'), bg)); check('chosen tab on ' + where, v('ink'), over(v('sel'), bg)); }
    check('side bar ink', v('side-ink'), side); check('side bar muted', v('side-muted'), side); check('side bar chosen', v('side-ink'), over(v('side-sel'), side));
    check('side bar main button', v('side-on'), over(v('side-main'), side)); check('side bar field', v('side-muted'), over(v('side-well'), side));
    for (const s of ['ok', 'warn', 'bad']) check(s, v(s), over(v(s + '-bg'), p));
  }
  assert.deepEqual([...new Set(bad)], []);
});

test('every skin in the list has its values, and the other way round', () => {
  const inCss = new Set([...css.matchAll(/data-bu-skin=(\w+)/g)].map((m) => m[1]));
  assert.deepEqual([...inCss, 'classic'].sort(), Object.keys(UI.SKINS).sort());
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
