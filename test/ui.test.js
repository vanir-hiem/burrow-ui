const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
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
    if (x?.endsWith(',var(--bu-glass)')) return x.replace('var(--bu-glass)', v['--bu-glass']);
    if ((m = /^var\((--[\w-]+)(?:,(.+))?\)$/.exec(x))) return read(v[m[1]] || m[2]);
    if ((m = /^light-dark\(([^,]+),([^)]+)\)$/.exec(x))) return m[mode === 'light' ? 1 : 2];
    if ((m = /^color-mix\(in srgb,(.+) (\d+)%,transparent\)$/.exec(x))) return `rgba(${rgba(read(m[1])).slice(0, 3)},${m[2] / 100})`;
    return x;
  };
  return (name) => { const x = read(v['--bu-' + name]); assert.ok(x, `${skin}: ${name}`); return x; };
}
// every look there is: Glass once for each gradient, plain and clear
const GLASS = Object.keys(UI.BACKS).flatMap((id) => ['', '[data-bu-clear]'].map((clear) => [`glass over ${id}${clear && ', clear'}`, 'glass',
  { ...pairs(block(`${id === 'aurora' ? ':root,' : ''}[data-bu-glass=${id}]`)), ...pairs(block(`:root[data-bu-skin=glass]${clear}`)) }]));
const LOOKS = Object.keys(UI.SKINS).flatMap((skin) => (skin === 'glass' ? GLASS : [[skin, skin, {}]]));
const rgba = (c) => { const m = /^rgba\((.+)\)$/.exec(c); return m ? m[1].split(',').map(Number) : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).concat(1); };
const over = (top, under) => { const [r, g, b, a] = rgba(top); return [r, g, b].map((v, i) => v * a + under[i] * (1 - a)); };
const countMix = /\.bu-tab>b\{[^}]*var\(--bu-accent\) (\d+)%/.exec(css)[1] / 100; // the rest of a count's colour is ink
const lum = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

for (const [look, skin, set] of LOOKS) for (const os of ['light', 'dark']) test(`words are readable (4.5:1) and marks visible (3:1) in ${look}, computer set to ${os}`, () => {
  const v = values(skin, os, set), bad = [];
  const tint = /^linear-gradient\((rgba\([^)]+\))/.exec(v('page'))?.[1] || 'rgba(0,0,0,0)'; // over the gradient of Glass
  const page = v('page').startsWith('linear') ? v('page').match(/#\w{6}/g).map((c) => over(tint, over(c, [0, 0, 0]))) : [over(v('page'), [255, 255, 255])];
  const check = (what, ink, bg, least = 4.5) => { const r = ratio(over(ink, bg), bg); if (r < least) bad.push(`${what} ${r.toFixed(2)}`); };
  for (const p of page) {
    for (const where of ['page', 'side', 'float', 'card', 'side-float', 'well']) {
      const bg = where === 'page' ? p : over(v(where), p), own = (name) => v((where.startsWith('side') && name !== 'edge' ? 'side-' : '') + name);
      // no part puts faint words on a chosen row, or on a hovered one in the pane (where Daylight has 4.24)
      for (const word of ['ink', 'muted', 'faint']) {
        check(`${word} on ${where}`, own(word), bg);
        for (const on of ['well', ...(word === 'faint' ? where === 'well' ? [] : ['hover'] : ['hover', 'sel'])]) check(`${word} on ${on} on ${where}`, own(word), over(own(on), bg));
      }
      check('main button on ' + where, own('on'), over(own('main'), bg));
      check('button edge on ' + where, own('edge'), bg, 2);
      const accent = rgba(own('accent')).slice(0, 3), ink = rgba(own('ink'));
      for (const [state, on] of [['', bg], ['hovered ', over(own('hover'), bg)], ['chosen ', over(own('sel'), bg)]]) {
        check(`a count in a tab on ${state}${where}`, `rgba(${accent.map((c, i) => c * countMix + ink[i] * (1 - countMix))},1)`, on);
        check(`breathing mark at its faintest on ${state}${where}`, `rgba(${accent},${v('breath')})`, on, 3);
        for (const mark of ['here', 'ok', 'warn', 'bad', 'faint', 'accent']) check(`${mark} mark on ${state}${where}`, own(mark), on, 3);
      }
    }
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
  const bar = pairs(block('.bu-bar:has([data-bu-nav=y])'));
  for (const name of Object.keys(pairs(block(':root')))) if (name.startsWith('--bu-side-')) assert.equal(bar[name.replace('side-', '')], `var(${name})`, name);
});
test('the pane beside a list is drawn on the well, and never takes on the side bar', () => {
  assert.match(block('.bu-detail'), /background:var\(--bu-well\)/);
  for (const [, sel, rule] of css.matchAll(/([^{}]*\.bu-detail[^{}]*)\{([^{}]*)\}/g)) assert.doesNotMatch(rule, /--bu-side|--bu-[\w-]+:/, sel);
});
test('no look rounds anything into a pill', () => {
  for (const [, name, size] of css.matchAll(/(--bu-r(?:-\w+)*):([^;]+);/g)) assert.equal(size, '6px', name);
});
test('Glass lies over the gradient that was picked, or over Aurora', () => {
  assert.deepEqual([...css.matchAll(/data-bu-glass=(\w+)/g)].map((m) => m[1]), Object.keys(UI.BACKS));
  const attrs = new Set(), html = { dataset: {}, toggleAttribute: (k, on) => (on ? attrs.add(k) : attrs.delete(k)) };
  globalThis.document = { documentElement: html };
  assert.equal(UI.setGlass('tide', true), 'tide'); assert.deepEqual([html.dataset.buGlass, ...attrs], ['tide', 'data-bu-clear']);
  assert.equal(UI.setGlass('toString'), 'aurora'); assert.deepEqual([html.dataset.buGlass, ...attrs], ['aurora']);
  delete globalThis.document;
});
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
  const parts = css.slice(css.indexOf('body{'));
  assert.equal(parts.match(/#[0-9a-f]{3,8}\b/gi), null);
});
// ---- the owner's colour on a look that hides it: the script shows it deeper or lighter ----
const src = rd('burrow-ui.js');
// extra: values an app overrules. eases: the app has a transition on everything. broken: asking for a style throws
function run(colour, skin, os, { extra = {}, eases = false, broken = false } = {}) { // the real script, on a page that only knows the values of a look
  const seen = { skin, os, style: {} }, now = () => values(seen.skin, seen.os, extra);
  const probeStyle = () => ({ setProperty(k, v, weight) { this[k] = v; this[`${k} weight`] = weight; } });
  let was = [0, 0, 0, 1], options; // with a transition running, a changed colour still reads as the one before
  const html = { style: { setProperty: (k, v) => { seen.style[k] = v; }, removeProperty: (k) => { delete seen.style[k]; } }, classList: { toggle() {} }, append() {}, addEventListener() {} };
  const computed = (e) => {
    if (broken) throw new Error('no style');
    if (e === html) return { getPropertyValue: (n) => now()(n.slice(5)) };
    const value = now()(e.style.color.slice(9, -1)), to = value === 'transparent' ? [0, 0, 0, 0] : rgba(value);
    const shown = !eases || (e.style.transition === 'none' && e.style['transition weight'] === 'important') ? to : was;
    was = to;
    return { color: `rgba(${shown.join(', ')})` };
  };
  const world = { document: { documentElement: html, body: null, createElement: () => ({ style: probeStyle(), remove() {} }), querySelectorAll: () => [], addEventListener() {} }, getComputedStyle: computed,
    matchMedia: (q) => ({ matches: false, addEventListener: (type, fn) => { if (q.includes('color-scheme')) seen.computer = (to) => { seen.os = to; fn(); }; } }),
    addEventListener() {}, requestAnimationFrame() {}, MutationObserver: class { constructor(fn) { seen.look = (to) => { seen.skin = to; if (options.attributeFilter.includes('data-bu-skin')) fn([{ target: html, attributeName: 'data-bu-skin' }]); }; } observe(target, o) { options = o; } takeRecords() {} }, ResizeObserver: class {} };
  vm.runInNewContext(src, world);
  world.BurrowUI.start({ colour });
  return Object.assign(seen, { UI: world.BurrowUI, shown: (name) => values(seen.skin, seen.os, { ...extra, ...seen.style })(name) });
}
// what the thread lies on: the page and what is on it, and in a side bar the bar, plain and as the chosen row
function grounds(skin, os, extra) {
  const v = values(skin, os, extra), bare = v('page') === 'transparent'; // then the app's own backdrop shows, and the card stands for it
  const page = v('page').startsWith('linear') ? v('page').match(/#\w{6}/g).map((c) => over(c, [0, 0, 0])) : [over(v(bare ? 'card' : 'page'), [255, 255, 255])];
  return {
    here: page.flatMap((p) => [p, ...['card', 'float', 'well', 'sel'].map((n) => over(v(n), p))]),
    'side-here': page.flatMap((p) => { const bar = over(v('side'), p); return [bar, over(v('side-sel'), bar)]; }),
  };
}
const least = (c, all) => Math.min(...all.map((bg) => ratio(over(c, bg), bg)));
const COLOURS = ['#a6e22e', '#fff3a0', '#ff4fd8', '#e0a35a', '#3b6fd4', '#fafafa', '#0a0a0a', '#54c7ec', '#c78bff', '#ff7a90'];
const hue = (c) => { const [r, g, b] = rgba(c), max = Math.max(r, g, b), d = max - Math.min(r, g, b); return d < 40 ? null : 60 * (max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4); };
for (const [look, skin, extra] of LOOKS) for (const os of ['light', 'dark']) test(`a chosen thread colour is seen (3:1) and otherwise left alone in ${look}, computer set to ${os}`, () => {
  const bad = [], on = grounds(skin, os, extra);
  for (const colour of COLOURS) {
    const page = run(colour, skin, os, { extra });
    assert.equal(page.style['--bu-here-set'], colour, 'what the app passed in is kept');
    for (const [name, all] of Object.entries(on)) {
      const shown = page.shown(name), where = `${name} ${colour} -> ${shown}`;
      if (least(shown, all) < 3) bad.push(`${where} ${least(shown, all).toFixed(2)}`);
      if (least(colour, all) >= 3 && shown !== colour) bad.push(`${where} passed already`);
      if (hue(colour) !== null && hue(shown) !== null && Math.abs(hue(colour) - hue(shown)) > 4) bad.push(`${where} another hue`);
      // only as far as it must go
      if (shown !== colour && least(shown, all) > 3.1) bad.push(`${where} further than needed, ${least(shown, all).toFixed(2)}`);
    }
  }
  assert.deepEqual(bad, []);
});
test('the thread colour is fitted again when the look or the computer changes, and goes when it is taken back', () => {
  const page = run('#a6e22e', 'burrow', 'dark');
  assert.equal(page.shown('here'), '#a6e22e');
  page.look('daylight'); assert.notEqual(page.shown('here'), '#a6e22e'); assert.ok(least(page.shown('here'), grounds('daylight', 'dark').here) >= 3);
  page.look('paper'); assert.equal(page.shown('here'), '#a6e22e');
  page.computer('light'); assert.ok(least(page.shown('here'), grounds('paper', 'light').here) >= 3); assert.notEqual(page.shown('here'), '#a6e22e');
  page.UI.set({ colour: '' }); assert.deepEqual(page.style, {});
});
for (const skin of Object.keys(UI.SKINS)) for (const os of ['light', 'dark']) test(`a page an app made transparent is judged by the card in ${skin}, computer set to ${os}`, () => {
  const extra = { '--bu-page': 'transparent' }, bad = [];
  for (const colour of COLOURS) for (const [name, all] of Object.entries(grounds(skin, os, extra))) {
    const shown = run(colour, skin, os, { extra }).shown(name);
    if (least(shown, all) < 3 || (least(colour, all) >= 3 && shown !== colour)) bad.push(`${name} ${colour} -> ${shown} ${least(shown, all).toFixed(2)}`);
  }
  assert.deepEqual(bad, []);
});
test('where no step can be seen on everything, the chosen colour stays, never plain black or white', () => {
  const page = run('#a6e22e', 'burrow', 'dark', { extra: { '--bu-page': '#000000', '--bu-card': '#ffffff' } });
  assert.equal(page.shown('here'), '#a6e22e');
});
test("an app's transition on everything does not make the script read the colour before", () => {
  for (const skin of ['daylight', 'glass']) {
    const plain = run('#3b6fd4', skin, 'dark'), eased = run('#3b6fd4', skin, 'dark', { eases: true });
    assert.deepEqual(eased.style, plain.style, skin);
  }
});
test('a page gradient written another way, or a style that cannot be read, never stops the look', () => {
  const extra = { '--bu-page': 'linear-gradient(160deg,rgb(250,250,250),navy)' };
  const page = run('#a6e22e', 'daylight', 'light', { extra });
  assert.ok(least(page.shown('here'), grounds('daylight', 'light', { '--bu-page': 'transparent' }).here) >= 3);
  const broken = run('#a6e22e', 'daylight', 'light', { broken: true });
  assert.deepEqual(broken.style, { '--bu-here-set': '#a6e22e' });
});
// ---- parts ----
const PARTS = `bu-btn bu-btn2 bu-btn3 bu-big bu-sq bu-tabs bu-tab bu-in bu-thread bu-bar bu-pagebar bu-end bu-say bu-sec bu-figs
  bu-rows bu-row bu-acts bu-table bu-state bu-opt bu-check bu-switch bu-field bu-pick bu-meter bu-swatches bu-fold bu-head bu-body bu-detail
  bu-menu bu-pop bu-msg bu-page bu-title bu-quiet`.split(/\s+/);
test('the parts in the css are the parts in the list: none missing, none left over', () => {
  const inCss = new Set([...css.matchAll(/[.#](bu-[\w-]+)/g)].map((m) => m[1]));
  assert.deepEqual([...inCss].sort(), [...PARTS, 'bu-calm', 'bu-near', 'bu-pull'].sort());
  for (const s of ['ok', 'warn', 'bad', 'off', 'run']) assert.ok(css.includes(`.bu-state[data-s=${s}]`), s);
  assert.doesNotMatch(css + rd('README.md'), /--bu-(ok|warn|bad)-bg/);
});
test('nothing is a pill: corners stay under 40px, and only a circle uses a percentage', () => {
  const sizes = [...css.matchAll(/border-radius:([^;}]+)/g)].map((m) => m[1]);
  assert.ok(sizes.length > 5);
  for (const s of sizes) assert.ok(/^(var\(--bu-r[\w-]*\)|50%)$/.test(s) || parseFloat(s) < 40, s);
  assert.ok(!css.includes('999px'));
});
test('tick boxes, switches and fields have an edge you can see', () => {
  assert.match(block('\n.bu-field'), /border:1px solid var\(--bu-edge\)/);
  for (const sel of ['.bu-check>input', '.bu-switch']) assert.match(block(sel), /border:1\.5px solid var\(--bu-faint\)/, sel);
});
test('everything that moves sits in one block, off for calm and for reduced motion', () => {
  const start = css.indexOf('@media (prefers-reduced-motion:no-preference){:root:not(.bu-calm){');
  let end = start, depth = 0;
  do { if (css[end] === '{') depth++; if (css[end] === '}') depth--; end++; } while (end < css.length && (depth || !css.slice(start, end).includes('{')));
  assert.ok(start > 0);
  assert.doesNotMatch(css.slice(0, start) + css.slice(end), /transition|animation|:active/);
});
test('the breathing mark breathes, and no fainter than the look allows', () => {
  assert.match(css, /@keyframes bu-run\{to\{opacity:var\(--bu-breath\)\}\}/);
  for (const skin of Object.keys(UI.SKINS)) assert.ok(values(skin, 'dark')('breath') < 1, skin);
});
test('only a mark without words has a fixed width in a row, so a state with words is never squeezed', () => {
  for (const [, sel, rule] of css.matchAll(/([^{}]*\.bu-row[^{}]*\.bu-state[^{}]*)\{([^{}]*)\}/g)) if (/(^|;)width:/.test(rule)) assert.match(sel, /\.bu-state:empty$/);
  assert.match(rd('demo.html'), /<\/div><span class="bu-state" data-s="ok">[^<]+<\/span><\/div>/);
});
test('a fold clips only while it moves, so a menu inside an open one is not cut off', () => {
  assert.match(block('.bu-body>*'), /overflow:clip/);
  assert.match(block('.bu-head[aria-expanded=true]+.bu-body>*'), /overflow:visible/);
});
test('a settings line has no inset and no rule of its own', () => {
  assert.doesNotMatch(block('.bu-opt'), /padding|border|margin/);
  assert.match(rd('demo.html'), /class="bu-opt"/);
});
test('the row that is open keeps its background while the pointer is on it', () => {
  const hover = [...css.matchAll(/([^{}]*tr\)[^{}]*:hover)\{background:var\(--bu-hover\)\}/g)].map((m) => m[1]);
  assert.equal(hover.length, 1); assert.match(hover[0], /:not\(\[aria-current=true\]\)/);
});
test('a pane that opens can be seen at once, or it could not take the focus: only one that shuts waits', () => {
  assert.match(css, /\.bu-detail\{transition:width [^}]*,visibility /); assert.match(css, /\.bu-detail\[data-open\]\{transition:width [^},]*\([^)]*\)\}/);
});
test('the pane has its width from one value', () => {
  assert.match(block(':root'), /--bu-detail-w:330px/);
  assert.equal(css.split('330px').length, 2);
  for (const sel of ['.bu-detail[data-open]', '.bu-detail>*']) assert.match(block(sel), /(^|;)width:var\(--bu-detail-w\)/, sel);
});
test('a narrow window has a smaller sentence and a narrower top bar', () => {
  const narrow = css.slice(css.indexOf('@media (max-width:760px){'));
  assert.match(narrow, /\.bu-say\{font-size:22px\}/); assert.match(narrow, /\.bu-bar\{padding-inline:18px\}/);
});
test('hidden hides every part', () => assert.match(css, /:root \[class\]\[hidden\]\{display:none\}/));
test('the demo page and the README show every part', () => {
  const demo = new Set([...rd('demo.html').matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(' '))), readme = rd('README.md');
  assert.deepEqual(PARTS.filter((c) => !demo.has(c)), ['bu-thread', 'bu-msg']); // the script adds these two
  assert.deepEqual(PARTS.filter((c) => !readme.includes('`' + c + '`')), []);
});
test('the demo page only uses classes that exist', () => {
  for (const [, list] of rd('demo.html').matchAll(/class="([^"]+)"/g)) for (const c of list.split(' ')) if (c.startsWith('bu-')) assert.ok(css.includes('.' + c), c);
});
test('icons are plain shapes, and an unknown name says so', () => {
  assert.match(UI.icon('bell', 20), /^<svg viewBox="0 0 24 24" width="20"[^>]*aria-hidden="true"><path/);
  assert.throws(() => UI.icon('toString'), /no icon/);
  for (const n of UI.ICONS) assert.match(UI.icon(n), /^<svg [^>]+>(<(path|circle|line|polyline|polygon|rect)( [\w-]+="[^"<>]*")+\/>)+<\/svg>$/, n);
});
