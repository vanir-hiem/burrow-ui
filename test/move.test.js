const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'burrow-ui.js'), 'utf8');

// ---- a small stand-in for the parts of a page the script touches. Time and frames only pass when a test says so ----
function matches(el, sel) { // lists of plain selectors: no spaces, no >
  return sel.split(/,(?![^(]*\))/).some((one) => {
    const parts = one.trim().match(/^[\w-]+|\.[\w-]+|\[[^\]]+\]|:not\([^)]+\)|:hover/g);
    assert.equal(parts.join(''), one.trim(), 'the stand-in does not know ' + one);
    return parts.every((p) => {
      if (p[0] === '.') return el.className.split(' ').includes(p.slice(1));
      if (p[0] === '[') { const [k, v] = p.slice(1, -1).replace(/"/g, '').split('='); return k in el.attrs && (v === undefined || el.attrs[k] === v); }
      if (p === ':hover') return el.hover;
      return p.startsWith(':not') ? !matches(el, p.slice(5, -1)) : el.tag === p;
    });
  });
}
class Style { setProperty(k, v) { this[k] = v; } removeProperty(k) { delete this[k]; } }
class El {
  constructor(page, tag, attrs = {}, ...kids) { Object.assign(this, { page, tag, attrs: { ...attrs }, children: [], parentElement: null, style: new Style(), on: {}, words: '', hover: false, moves: [], box: {} }); this.append(...kids); }
  get className() { return this.attrs.class || ''; } set className(v) { this.attrs.class = v; }
  get classList() { return { toggle: (c, on) => { const all = new Set(this.className.split(' ').filter(Boolean)); all[on ? 'add' : 'delete'](c); this.className = [...all].join(' '); }, contains: (c) => this.className.split(' ').includes(c) }; }
  get dataset() { return { buNav: this.attrs['data-bu-nav'] }; }
  get id() { return this.attrs.id || ''; }
  get hidden() { return 'hidden' in this.attrs; } set hidden(v) { this.toggleAttribute('hidden', v); }
  getAttribute(k) { return this.attrs[k] ?? null; } setAttribute(k, v) { this.attrs[k] = String(v); this.page.log.push([this, k]); } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  toggleAttribute(k, on) { if (on) this.setAttribute(k, ''); else this.removeAttribute(k); }
  get textContent() { return this.words + this.children.map((c) => c.textContent).join(''); } set textContent(v) { this.words = String(v); this.page.log.push([this, 'text']); }
  append(...kids) { kids.forEach((k) => this.appendChild(k)); } appendChild(k) { k.remove(); k.parentElement = this; this.children.push(k); return k; }
  after(k) { k.remove(); k.parentElement = this.parentElement; this.parentElement.children.splice(this.parentElement.children.indexOf(this) + 1, 0, k); }
  remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter((c) => c !== this); this.parentElement = null; }
  replaceChildren(...kids) { [...this.children].forEach((c) => c.remove()); this.append(...kids); }
  get nextElementSibling() { const all = this.parentElement?.children || []; return all[all.indexOf(this) + 1] || null; } get previousElementSibling() { const all = this.parentElement?.children || []; return all[all.indexOf(this) - 1] || null; }
  contains(o) { for (; o; o = o.parentElement) if (o === this) return true; return false; }
  get isConnected() { return this.page.html.contains(this); }
  matches(sel) { return matches(this, sel); } closest(sel) { for (let e = this; e; e = e.parentElement) if (e.matches(sel)) return e; return null; }
  querySelectorAll(sel) { return this.children.flatMap((c) => [...(c.matches(sel) ? [c] : []), ...c.querySelectorAll(sel)]); } querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  // places count from the nearest nav, as they do in a page where the nav is position:relative
  get offsetParent() { for (let e = this; e; e = e.parentElement) if (e.hidden || !e.isConnected) return null; return this.parentElement?.closest('[data-bu-nav]') || this.page.body; }
  get offsetLeft() { return this.box.x || 0; } get offsetTop() { return this.box.y || 0; } get offsetWidth() { return this.offsetParent ? this.box.w || 10 : 0; } get offsetHeight() { return this.box.h || 10; }
  get scrollHeight() { return 500; } get clientWidth() { return 500; }
  getClientRects() { return this.offsetParent ? [1] : []; }
  getBoundingClientRect() { const i = this.parentElement ? this.parentElement.children.indexOf(this) : 0; return { left: 0, top: i * 40, width: this.offsetWidth, height: 40 }; }
  animate(frames, time) { const a = { frames, ...time, playState: 'running', cancel() { a.playState = 'idle'; } }; this.moves.push(a); return a; } getAnimations() { return this.moves.filter((a) => a.playState !== 'idle'); }
  addEventListener(type, fn) { (this.on[type] ||= []).push(fn); } fire(type, e = {}) { (this.on[type] || []).forEach((fn) => fn({ type, target: this, ...e })); if (type === 'click') this.onclick?.({ target: this }); }
  focus() { const was = this.page.document.activeElement; if (was === this || !this.isConnected || this.hasAttribute('disabled')) return; for (let e = this; e; e = e.parentElement) if (e.inert || e.hidden) return; this.page.document.activeElement = this; was.bubble('focusout'); this.bubble('focusin', { relatedTarget: was }); } blur() { if (this.page.document.activeElement === this) { this.page.document.activeElement = this.page.body; this.bubble('focusout'); } }
  bubble(type, e = {}) { for (let x = this; x; x = x.parentElement) (x.on[type] || []).forEach((fn) => fn({ type, target: this, ...e })); }
}
function open(o = {}) {
  const page = { log: [], html: null, frames: [], timers: [], now: 0, listeners: [], sized: new Set(), looks: 0, reduced: !!o.reduced };
  const el = (tag, attrs, ...kids) => { const words = kids.filter((k) => typeof k === 'string').join(''), e = new El(page, tag, attrs, ...kids.filter((k) => typeof k !== 'string')); e.words = words; return e; };
  page.html = el('html'); page.body = el('body'); if (!o.early) page.html.append(page.body);
  const document = { documentElement: page.html, get body() { return page.body.parentElement ? page.body : null; }, activeElement: page.body, createElement: (tag) => el(tag), querySelectorAll: (s) => page.html.querySelectorAll(s), querySelector: (s) => page.html.querySelector(s), addEventListener: (type, fn) => page.listeners.push([type, fn]) };
  page.document = document; page.html.on = {};
  const add = page.html.addEventListener.bind(page.html); page.html.addEventListener = (type, fn) => { page.listeners.push([type, fn]); add(type, fn); };
  const world = { document, innerWidth: 1000, devicePixelRatio: 1, getComputedStyle: (e) => ({ height: '40px', translate: 'none', getPropertyValue: () => '', ...e.style, ...e.computed }), matchMedia: () => ({ matches: page.reduced }),
    addEventListener: (type, fn) => page.listeners.push([type, fn]), requestAnimationFrame: (fn) => page.frames.push(fn),
    setTimeout: (fn, ms) => { page.timers.push({ fn, at: page.now + ms, id: page.timers.length + 1 }); return page.timers.length; }, clearTimeout: (id) => { if (page.timers[id - 1]) page.timers[id - 1].fn = null; },
    MutationObserver: class { constructor(fn) { page.looks++; page.changed = fn; } observe() {} takeRecords() {} },
    ResizeObserver: class { constructor(fn) { page.looks++; page.resized = (...els) => fn(els.map((target) => ({ target }))); } observe(e) { page.sized.add(e); } unobserve(e) { page.sized.delete(e); } } };
  vm.runInNewContext(src, world);
  page.frame = () => page.frames.splice(0).forEach((fn) => fn());
  page.redrawn = () => { page.changed?.([]); page.frame(); }; // what the browser does after the page changed
  page.wait = (ms) => { page.now += ms; page.timers.forEach((t) => { if (t.fn && t.at <= page.now) { const fn = t.fn; t.fn = null; fn(); } }); return new Promise((r) => setImmediate(r)); };
  page.key = (key, e = {}) => page.listeners.filter(([type]) => type === 'keydown').forEach(([, fn]) => fn({ key, target: document.activeElement, preventDefault() {}, ...e }));
  return Object.assign(page, { el, UI: world.BurrowUI });
}
const tab = (p, words, x, on, y = 0) => { const t = p.el('button', { class: 'bu-tab', 'aria-current': String(!!on) }, words); t.box = { x, y, w: 50, h: 30 }; return t; };
function tabs(p, on = 0) { const nav = p.el('nav', { 'data-bu-nav': '' }, ...['Books', 'Late', 'Readers'].map((w, i) => tab(p, w, i * 80, i === on))); p.body.append(nav); return nav; }
const choose = (nav, i) => nav.querySelectorAll('.bu-tab').forEach((t, n) => t.setAttribute('aria-current', n === i));
const line = (nav) => nav.querySelector('.bu-thread');
const folder = (p, name, open, ...pages) => p.el('div', { class: 'bu-fold' }, p.el('button', { class: 'bu-head', 'aria-expanded': String(open) }, name), p.el('div', { class: 'bu-body' }, p.el('div', {}, ...pages)));
const expanded = (p) => p.html.querySelectorAll('.bu-head').map((h) => h.getAttribute('aria-expanded')).join(' ');

// ---- options ----
test("readColour keeps a chosen colour, and gives '' for none, the old default, black and nonsense", () => {
  const { readColour } = open().UI;
  assert.equal(readColour(''), ''); assert.equal(readColour('#3ef0ff'), ''); assert.equal(readColour('#000000'), '');
  assert.equal(readColour('#ff4fd8'), '#ff4fd8');
  for (const v of ['red', '#fff', 'url(x)', undefined, null, 7]) assert.equal(readColour(v), '', String(v));
  assert.equal(readColour('#3EF0FF'), ''); assert.equal(readColour('#FF4FD8'), '#ff4fd8');
});
test('an app that still sends wave, ripple or parts works, and they are not options', () => {
  const { UI } = open();
  assert.deepEqual(Object.keys(UI.set({ wave: true, ripple: false })).sort(), ['calm', 'card', 'colour', 'magnetic', 'pull']);
  UI.start({ parts: '.card', wave: true });
  assert.deepEqual({ ...UI.set() }, { magnetic: false, colour: '', calm: false, pull: null, card: null });
});
test('the pull is off until it is asked for, and an option keeps its value until it is set again', () => {
  const { UI } = open(); UI.set({ calm: true }); UI.start({ magnetic: true });
  assert.equal(UI.set().calm, true); assert.equal(UI.set().magnetic, true);
});
test("the owner's colour goes on the page, and leaves it when it is taken back", () => {
  const p = open(), css = p.html.style; p.UI.start({ colour: '#ff4fd8' });
  assert.equal(css['--bu-here-set'], '#ff4fd8');
  p.UI.set({ colour: '#3ef0ff' }); assert.ok(!('--bu-here-set' in css));
});
test('start() twice listens once', () => {
  const p = open(); tabs(p); p.UI.start(); const n = p.listeners.length;
  p.UI.start({ calm: true }); assert.equal(p.listeners.length, n); assert.equal(p.looks, 2); assert.ok(p.html.classList.contains('bu-calm'));
});
test('start() works on an empty page, and before there is a page', () => {
  const none = open(); none.UI.start(); none.redrawn(); none.key('Escape'); none.UI.thread(null);
  const p = open({ early: true }); p.UI.start(); p.frame();
  p.html.append(p.body); const nav = tabs(p); p.redrawn();
  assert.equal(line(nav).style.transform, 'translate(0px,29px)');
});
test('the old outline is gone', () => assert.doesNotMatch(src, /bu-ring|bu-glow|bu-wave|ripple|createElementNS/));

// ---- the thread ----
test('every nav gets one thread, on its current item, at once', () => {
  const p = open(), nav = tabs(p, 1); p.UI.start(); p.frame();
  assert.equal(nav.querySelectorAll('.bu-thread').length, 1); assert.equal(line(nav).getAttribute('aria-hidden'), 'true'); assert.equal(line(nav).tag, 'i');
  assert.equal(line(nav).style.transform, 'translate(80px,29px)'); assert.equal(line(nav).style.width, '50px');
  assert.equal(line(nav).moves.length, 0);
  p.redrawn(); p.UI.thread(nav); assert.equal(nav.querySelectorAll('.bu-thread').length, 1);
});
test('it glides to a new current item, from where it was', () => {
  const p = open(), nav = tabs(p); p.UI.start(); p.frame();
  choose(nav, 2); p.redrawn();
  assert.equal(line(nav).style.transform, 'translate(160px,29px)');
  assert.equal(line(nav).moves[0].frames[0].translate, '-160px 0px');
});
test('a glide that is interrupted goes on from where it is on screen', () => {
  const p = open(), nav = tabs(p); p.UI.start(); p.frame();
  choose(nav, 2); p.redrawn(); line(nav).computed = { translate: '-100px 0px' }; // 60 along
  choose(nav, 1); p.redrawn();
  assert.equal(line(nav).moves.at(-1).frames[0].translate, '-20px 0px');
});
test('the spring never goes past the end of its nav, where it would make a scroll bar flash', () => {
  for (const [kind, from, to] of [['', { x: 0 }, { x: 470 }], ['y', { y: 0 }, { y: 470 }]]) {
    const p = open(), nav = tabs(p); nav.setAttribute('data-bu-nav', kind); nav.children[0].box = { w: 50, h: 30, ...from }; nav.children[2].box = { w: 50, h: 30, ...to };
    p.UI.start(); p.frame(); choose(nav, 2); p.redrawn(); choose(nav, 0); p.redrawn();
    assert.deepEqual(line(nav).moves.map((m) => /1\.35/.test(m.easing)), [false, true], kind);
  }
});
test('its length goes on from what is on screen as well', () => {
  const p = open(), nav = tabs(p); nav.children[2].box.w = 90; p.UI.start(); p.frame(); const grown = () => line(nav).moves.filter((m) => 'width' in m.frames[0]).at(-1).frames.map((f) => f.width).join(' to ');
  choose(nav, 2); p.redrawn(); assert.equal(grown(), '50px to 90px');
  line(nav).computed = { width: '62px' }; choose(nav, 1); p.redrawn(); assert.equal(grown(), '62px to 50px');
  choose(nav, 2); p.redrawn(); line(nav).computed = { width: '50px' }; choose(nav, 1); p.redrawn(); assert.equal(grown(), '50px to 50px', 'back before it had moved: the glide to the other one may not go on');
});
test('aria-selected counts too, and in a side bar the thread stands behind the item', () => {
  const p = open(), nav = tabs(p); nav.setAttribute('data-bu-nav', 'y');
  nav.children.forEach((t, i) => { t.removeAttribute('aria-current'); t.box = { x: 5, y: i * 34, w: 180, h: 34 }; }); nav.children[1].setAttribute('aria-selected', 'true');
  p.UI.start(); p.frame();
  assert.equal(line(nav).style.transform, 'translate(0px,34px)'); assert.equal(line(nav).style.height, '34px'); assert.equal(line(nav).style.width, undefined);
});
test('a redraw puts it back at once, also when the item moved', () => {
  const p = open(), nav = tabs(p, 1); p.UI.start(); p.frame();
  nav.replaceChildren(tab(p, 'Books', 0), tab(p, 'New', 60), tab(p, 'Late', 140, true)); p.redrawn();
  assert.equal(line(nav).style.transform, 'translate(140px,29px)'); assert.equal(line(nav).moves.length, 0);
});
test('a redraw that also changes the current item glides from the old one', () => {
  const p = open(), nav = tabs(p); p.UI.start(); p.frame();
  nav.replaceChildren(tab(p, 'Books', 0), tab(p, 'Late', 80, true)); p.redrawn();
  assert.equal(line(nav).moves[0].frames[0].translate, '-80px 0px');
});
test('a new nav never starts from the corner', () => {
  const p = open(); p.UI.start(); p.frame(); const nav = tabs(p, 2); p.redrawn();
  assert.equal(line(nav).moves.length, 0); assert.equal(line(nav).style.transform, 'translate(160px,29px)');
});
test('when a size changes it stays on its item, without a glide of its own', () => {
  const p = open(), nav = tabs(p, 1); p.UI.start(); p.frame();
  nav.children[1].box.x = 0; nav.children[1].box.y = 30; p.resized(nav);
  assert.equal(line(nav).style.transform, 'translate(0px,59px)'); assert.equal(line(nav).moves.length, 0);
});
test('thread(nav, true) jumps', () => {
  const p = open(), nav = tabs(p); p.UI.start(); p.frame(); choose(nav, 2); p.UI.thread(nav, true);
  assert.equal(line(nav).style.transform, 'translate(160px,29px)'); assert.equal(line(nav).moves.length, 0);
});
test('it marks the head of a closed fold, the outermost one, and the item again when it opens', () => {
  const p = open(), item = tab(p, 'Loans', 0, true, 34), inner = folder(p, 'Inner', true, item), outer = folder(p, 'Outer', true, inner);
  const nav = p.el('nav', { 'data-bu-nav': 'y' }, outer); p.body.append(nav); inner.children[0].box = { y: 20, h: 30 }; outer.children[0].box = { y: 3, h: 30 };
  p.UI.start(); p.frame(); const at = () => line(nav).style.transform;
  assert.equal(at(), 'translate(0px,34px)');
  inner.children[0].setAttribute('aria-expanded', 'false'); p.resized(outer); assert.equal(at(), 'translate(0px,20px)'); assert.equal(line(nav).moves.length, 1);
  outer.children[0].setAttribute('aria-expanded', 'false'); p.resized(outer); assert.equal(at(), 'translate(0px,3px)');
  outer.children[0].setAttribute('aria-expanded', 'true'); inner.children[0].setAttribute('aria-expanded', 'true'); p.resized(outer); assert.equal(at(), 'translate(0px,34px)');
});
test('a fold body without a head does not stop the thread', () => {
  const p = open(), nav = p.el('nav', { 'data-bu-nav': 'y' }, p.el('div', { class: 'bu-body' }, tab(p, 'Loans', 0, true, 34))); p.body.append(nav);
  p.UI.start(); assert.equal(line(nav).style.transform, 'translate(0px,34px)');
});
test('with nothing current, or on a page nobody sees, it is hidden and comes back without a glide', () => {
  const p = open(), nav = tabs(p); p.UI.start(); p.frame();
  choose(nav, -1); p.redrawn(); assert.equal(line(nav).hidden, true);
  choose(nav, 2); p.redrawn(); assert.equal(line(nav).hidden, false); assert.equal(line(nav).moves.length, 0);
  p.body.hidden = true; p.resized(nav); choose(nav, 0); p.redrawn(); p.body.hidden = false; p.resized(nav);
  assert.equal(line(nav).moves.length, 0); assert.equal(line(nav).style.transform, 'translate(0px,29px)');
});
test('many changes are one look, and redraws leave nothing behind', () => {
  const p = open(), nav = tabs(p); p.UI.start(); p.frame(); const before = p.sized.size;
  p.changed([]); p.changed([]); assert.equal(p.frames.length, 1); p.frame();
  for (let i = 0; i < 50; i++) { nav.replaceChildren(tab(p, 'Books', 0, true), tab(p, 'Late', 80), tab(p, 'Readers', 160)); p.redrawn(); }
  assert.equal(p.sized.size, before); assert.ok([...p.sized].every((e) => e.isConnected)); assert.equal(p.frames.length, 0);
  nav.remove(); p.redrawn(); assert.equal(p.sized.size, 0);
});

// ---- folds ----
test('fold switches, opens or closes, and one open at a time closes the other', () => {
  const p = open(); p.body.append(p.el('div', { 'data-bu-one': '' }, folder(p, 'A', true), folder(p, 'B', false))); const [a, b] = p.html.querySelectorAll('.bu-head');
  p.UI.fold(b); assert.equal(expanded(p), 'false true');
  p.UI.fold(b, true); assert.equal(expanded(p), 'false true');
  p.UI.fold(b); assert.equal(expanded(p), 'false false');
  p.UI.fold(a, false); assert.equal(expanded(p), 'false false');
});
test('without data-bu-one the others stay, and a fold in a fold does not close the one around it', () => {
  const p = open(), list = p.el('div', {}, folder(p, 'A', true, folder(p, 'In A', false)), folder(p, 'B', false)); p.body.append(list); const [, inA, b] = p.html.querySelectorAll('.bu-head');
  p.UI.fold(b); assert.equal(expanded(p), 'true false true');
  list.setAttribute('data-bu-one', ''); p.UI.fold(b, false); p.UI.fold(inA); assert.equal(expanded(p), 'true true false');
});

test('a fold may have a wrapper with another name', () => {
  const p = open(), wrap = (n, on) => p.el('section', {}, p.el('button', { class: 'bu-head', 'aria-expanded': on }, n), p.el('div', { class: 'bu-body' })); p.body.append(p.el('div', { 'data-bu-one': '' }, wrap('A', 'true'), wrap('B', 'false')));
  p.UI.fold(p.html.querySelectorAll('.bu-head')[1]); assert.equal(expanded(p), 'false true');
});

// ---- the pane beside a list ----
function desk() {
  const p = open(), rows = ['Atlas', 'Moss'].map((w) => p.el('div', { class: 'bu-row', tabindex: '0' }, w)), main = p.el('main', {}, ...rows); p.body.append(p.el('div', {}, main)); p.UI.start();
  return { ...p, p, main, rows, pane: () => main.nextElementSibling, node: (w) => p.el('div', {}, p.el('button', {}, w)) };
}
test('detail opens a pane beside the list and marks the row; another row takes its place', () => {
  const { UI, main, rows, pane, node } = desk(), one = node('one'), two = node('two');
  UI.detail(main, one, rows[0]);
  assert.equal(pane().className, 'bu-detail'); assert.ok(pane().hasAttribute('data-open')); assert.deepEqual(pane().children, [one]); assert.equal(rows[0].getAttribute('aria-current'), 'true');
  UI.detail(main, two, rows[1]);
  assert.deepEqual(pane().children, [two]); assert.equal(rows[0].getAttribute('aria-current'), null); assert.equal(rows[1].getAttribute('aria-current'), 'true');
  UI.detail(main, null);
  assert.ok(!pane().hasAttribute('data-open')); assert.equal(rows[1].getAttribute('aria-current'), null); assert.equal(main.parentElement.children.length, 2);
});
test('new content in an open pane keeps the focus in it: on the same control, one in the same place, or the pane', () => {
  const { p, UI, main, rows, pane } = desk(), sheet = (...ids) => p.el('div', {}, ...ids.map((id) => p.el('button', id ? { id } : {}))), one = sheet('', 'print', ''), on = () => p.document.activeElement;
  UI.detail(main, one, rows[0]); one.children[1].focus();
  const two = sheet('print', '', ''); UI.detail(main, two, rows[1]); assert.equal(on(), two.children[0], 'the same id');
  two.children[2].focus(); const three = sheet('', '', ''); UI.detail(main, three, rows[1]); assert.equal(on(), three.children[2], 'the same place');
  const four = sheet(''); UI.detail(main, four, rows[1]); assert.equal(on(), pane()); assert.equal(pane().tabIndex, -1);
  UI.detail(main, sheet('', ''), rows[1]); assert.equal(on(), pane(), 'and it stays there');
  rows[0].focus(); UI.detail(main, sheet(''), rows[1]); assert.equal(on(), rows[0], 'focus outside the pane is left alone');
});
test('where the pane covers the window, the focus goes into it when it opens, and back to the row when it closes', () => {
  const { p, UI, main, rows, node } = desk(), pane = p.el('aside', { class: 'bu-detail' }), n = node('Close'); main.after(pane); rows[0].focus();
  UI.detail(main, n, rows[0]); assert.equal(p.document.activeElement, rows[0], 'beside the list it stays on the row'); UI.detail(main, null);
  pane.computed = { position: 'fixed' }; UI.detail(main, n, rows[0]); assert.equal(p.document.activeElement, n.children[0]);
  UI.detail(main, null); assert.equal(p.document.activeElement, rows[0]);
  UI.detail(main, p.el('div', {}, 'only words'), rows[0]); assert.equal(p.document.activeElement, pane);
});
test('Esc closes the pane, and the focus that was in it goes back to the row', () => {
  const { p, UI, main, rows, pane, node } = desk(), n = node('one'); UI.detail(main, n, rows[0]);
  n.children[0].focus(); p.key('Escape'); assert.ok(!pane().hasAttribute('data-open')); assert.equal(p.document.activeElement, rows[0]);
  UI.detail(main, n, rows[0]); rows[1].focus(); p.key('Escape'); assert.equal(p.document.activeElement, rows[1], 'focus elsewhere stays where it is');
});
test('Esc leaves the pane open when it is for something on top', () => {
  const { p, UI, main, rows, pane, node } = desk(); UI.detail(main, node('one'), rows[0]); const isOpen = () => pane().hasAttribute('data-open');
  p.key('Escape', { defaultPrevented: true }); assert.ok(isOpen()); p.key('Enter'); assert.ok(isOpen());
  const box = p.el('dialog', { open: '' }), menu = p.el('div', { class: 'bu-menu' }); p.body.append(box); p.key('Escape'); assert.ok(isOpen()); box.remove();
  p.body.append(menu); p.key('Escape'); assert.ok(isOpen()); menu.hidden = true;
  const pop = p.el('div', { popover: '' }); p.body.append(pop); p.key('Escape'); assert.ok(isOpen()); pop.hidden = true; /* as the browser does with a shut one */ p.key('Escape'); assert.ok(!isOpen());
});
test('a list redrawn while the pane is open: the new row gets the focus back', () => {
  const { p, UI, main, rows, node } = desk(), n = node('one'); UI.detail(main, n, rows[0]); n.children[0].focus();
  const again = p.el('div', { class: 'bu-row', tabindex: '0', 'aria-current': 'true' }, 'Atlas'); main.replaceChildren(again);
  UI.detail(main, null); assert.equal(p.document.activeElement, again); assert.equal(again.getAttribute('aria-current'), null);
});

// ---- messages ----
const said = (p) => p.html.querySelector('.bu-msg'), up = (p) => said(p).hasAttribute('data-open');
test('a message is spoken: its place is on the page before the words are, and it opens before it is written', () => {
  const p = open(); p.UI.start(); p.frame(); assert.ok(said(p).closest('[role=status]')); p.log.length = 0;
  p.UI.message('Saved.');
  const order = p.log.map(([e, k]) => (e === said(p) || said(p).contains(e)) && k); assert.ok(order.indexOf('data-open') >= 0 && order.indexOf('data-open') < order.indexOf('text'));
  assert.ok(said(p).textContent.includes('Saved.')); assert.equal(said(p).querySelector('button').hidden, true);
});
test('it stays 2.6 seconds, a second one replaces it and starts the time again', async () => {
  const p = open(); p.UI.message('One'); await p.wait(2000); p.UI.message('Two');
  assert.equal(p.html.querySelectorAll('.bu-msg').length, 1); assert.ok(said(p).textContent.startsWith('Two'));
  await p.wait(2599); assert.ok(up(p)); await p.wait(1); assert.ok(!up(p));
});
test('with undo it stays 6 seconds, and undo is called once', async () => {
  const p = open(); let n = 0; p.UI.message('Gone', { undo: () => n++ }); const b = said(p).querySelector('button');
  assert.equal(b.textContent, 'Undo'); assert.equal(b.hidden, false);
  await p.wait(5999); assert.ok(up(p)); b.fire('click'); assert.ok(!up(p)); b.fire('click'); assert.equal(n, 1);
  p.UI.message('Gone', { undo: () => n++, label: 'Put it back' }); assert.equal(b.textContent, 'Put it back'); await p.wait(6000); assert.ok(!up(p)); b.fire('click'); assert.equal(n, 1);
});
test('undo can say something itself', () => {
  const p = open(); p.UI.message('Gone', { undo: () => p.UI.message('Back again') }); said(p).querySelector('button').fire('click');
  assert.ok(up(p)); assert.ok(said(p).textContent.startsWith('Back again'));
});
test('the time stops while the pointer or the focus is on an undo', async () => {
  const p = open(); p.UI.message('Gone', { undo() {} }); const m = said(p), b = m.querySelector('button');
  m.hover = true; m.fire('pointerenter'); await p.wait(9000); assert.ok(up(p)); b.focus(); m.hover = false; m.fire('pointerleave'); await p.wait(9000); assert.ok(up(p));
  b.blur(); await p.wait(5999); assert.ok(up(p)); await p.wait(1); assert.ok(!up(p));
  p.UI.message('Saved.'); await p.wait(2000); m.hover = true; m.fire('pointerenter'); await p.wait(600); assert.ok(!up(p), 'a pointer that happens to lie there does not keep a plain message');
});
test('after a pressed undo the focus is back where it came from', () => {
  const p = open(), from = p.el('button', {}, 'Clear'); p.body.append(from); from.focus();
  p.UI.message('Gone', { undo() {} }); const b = said(p).querySelector('button'); b.focus(); b.fire('click');
  assert.equal(p.document.activeElement, from);
});

test('a plain message in the place of an undo that has the focus sends the focus back first', () => {
  const p = open(), from = p.el('button', {}, 'Clear'); p.body.append(from); from.focus();
  p.UI.message('Gone', { undo() {} }); const b = said(p).querySelector('button'); b.focus(); let hiddenFirst; from.on.focusin = [() => { hiddenFirst = b.hidden; }];
  p.UI.message('Saved.'); assert.equal(p.document.activeElement, from); assert.equal(hiddenFirst, false); assert.ok(up(p));
  p.UI.message('Gone', { undo() {} }); b.focus(); p.UI.message('Gone too', { undo() {} }); assert.equal(p.document.activeElement, b, 'another undo keeps it');
});
test('a message before there is a page is shown once there is one, and only the last', () => {
  const p = open({ early: true }), ready = () => p.listeners.filter(([type]) => type === 'DOMContentLoaded').forEach(([, fn]) => fn());
  p.UI.message('One'); p.UI.message('Two', { label: 'Back', undo() {} }); p.html.append(p.body); ready();
  assert.ok(up(p)); assert.equal(said(p).textContent, 'TwoBack'); assert.equal(p.log.filter(([, k]) => k === 'data-open').length, 1);
  const q = open({ early: true }); q.UI.message('Early'); q.html.append(q.body); q.UI.message('Later'); q.listeners.forEach(([type, fn]) => type === 'DOMContentLoaded' && fn()); assert.ok(said(q).textContent.startsWith('Later'));
});

// ---- lists ----
const list = (p, n = 3) => { const box = p.el('div', { class: 'bu-rows' }, ...Array.from({ length: n }, (_, i) => p.el('div', { class: 'bu-row' }, 'row ' + i))); p.body.append(box); return box; };
const settled = async (promise) => { let done = false; promise.then(() => { done = true; }); await new Promise((r) => setImmediate(r)); return done; };
test('with calm on, or less motion asked for, leave takes the row away without waiting', async () => {
  for (const p of [open(), open({ reduced: true })]) {
    if (!p.reduced) p.UI.start({ calm: true }); const box = list(p), row = box.children[1];
    assert.ok(await settled(p.UI.leave(row))); assert.equal(box.children.length, 2); assert.equal(row.moves.length, 0);
    p.UI.enter(box.children[0]); assert.equal(box.children[0].moves.length, 0);
  }
});
test('leave folds the row away first, and nobody can press its buttons meanwhile', async () => {
  const p = open(), box = list(p), row = box.children[1]; let done = false; p.UI.leave(row).then(() => { done = true; });
  assert.equal(row.inert, true); assert.equal(row.moves[0].frames[1].height, 0); await p.wait(300); assert.ok(!done && row.isConnected);
  await p.wait(40); assert.ok(done && !row.isConnected); assert.equal(row.inert, false); assert.deepEqual(row.getAnimations(), []);
});
test('a row that has the focus hands it to the next row before it goes, or to the one before', async () => {
  for (const calm of [false, true]) {
    const p = open(), row = (...kids) => p.el('div', { class: 'bu-row' }, ...kids), b = (attrs) => p.el('button', attrs), on = () => p.document.activeElement; p.UI.set({ calm });
    const box = p.el('div', {}, row(b()), row(b(), b()), row(p.el('i')), row(b({ disabled: '' }), b()), row(b())); p.body.append(box); const [r0, r1, , r3, r4] = box.children;
    r1.children[1].focus(); p.UI.leave(r1); assert.equal(on(), r3.children[1], 'past a row without controls and a control that is off');
    p.UI.leave(r3); assert.equal(on(), r4.children[0]); p.UI.leave(r4); assert.equal(on(), r0.children[0], 'back over the rows that are leaving');
    r0.children[0].focus(); const other = b(); p.body.append(other); other.focus(); p.UI.leave(r0); assert.equal(on(), other, 'focus elsewhere is left alone'); await p.wait(400);
  }
  const p = open(), box = list(p, 2); box.children.forEach((r) => r.setAttribute('tabindex', '0')); box.children[0].focus(); p.UI.leave(box.children[0]); assert.equal(p.document.activeElement, box.children[1], 'a row you can open is a control itself');
});
test('an Enter that moved the focus does not press what has it now, also when it is held down', () => {
  const p = open(), box = list(p, 3); p.UI.start(); box.children.forEach((r) => r.setAttribute('tabindex', '0')); box.children[0].focus();
  const send = (type, extra) => { const e = { type, key: 'Enter', ...extra, stopped: false, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; }, stopPropagation() { e.stopped = true; } }; p.listeners.filter(([t]) => t === type).forEach(([, fn]) => fn(e)); return e.defaultPrevented && e.stopped; };
  assert.equal(send('keydown'), false); assert.equal(send('keypress'), false, 'an Enter that moves nothing works'); assert.equal(send('keydown', { repeat: true }), false);
  p.UI.leave(box.children[0]); assert.equal(send('keypress'), true); assert.equal(send('keydown', { repeat: true }), true); assert.equal(send('keydown', { repeat: true, key: 'Tab' }), false);
  assert.equal(send('keydown'), false, 'let go and pressed again'); assert.equal(send('keypress'), false);
});
test('leave and enter do not mind a row that is already gone', async () => {
  const p = open(), box = list(p), row = box.children[0]; assert.ok(await settled(p.UI.leave(null))); p.UI.enter(null); p.UI.enter(p.el('div'));
  const gone = p.UI.leave(row); box.replaceChildren(p.el('div', {}, 'new')); await p.wait(340); assert.ok(await settled(gone)); assert.equal(box.children.length, 1);
});
test('a row put back while it is leaving stays', async () => {
  const p = open(), box = list(p), row = box.children[0], going = p.UI.leave(row); await p.wait(100); p.UI.enter(row);
  assert.equal(row.inert, false); assert.equal(row.getAnimations().length, 1); await p.wait(400); assert.ok(await settled(going)); assert.ok(row.isConnected);
  row.inert = true; p.UI.enter(row); assert.equal(row.inert, true, 'what the app made inert itself stays so');
});
test('glide moves the children from where they were, and a new one comes in', () => {
  const p = open(), box = list(p), [a, b, c] = box.children, fresh = p.el('div', {}, 'new');
  p.UI.glide(box, () => box.replaceChildren(c, b, a, fresh));
  assert.equal(c.moves[0].frames[0].translate, '0px 80px'); assert.equal(a.moves[0].frames[0].translate, '0px -80px'); assert.equal(b.moves.length, 0); assert.equal(fresh.moves[0].frames[0].opacity, 0);
});
test('set({ calm }) works while running: nothing glides, everything still happens', () => {
  const p = open(), box = list(p), nav = tabs(p); p.UI.start(); p.frame(); p.UI.set({ calm: true });
  p.UI.glide(box, () => box.append(box.children[0])); assert.ok(box.children.every((e) => !e.moves.length)); assert.equal(box.children[2].textContent, 'row 0');
  choose(nav, 2); p.redrawn(); assert.equal(line(nav).moves.length, 0); assert.equal(line(nav).style.transform, 'translate(160px,29px)');
  p.UI.set({ calm: false }); choose(nav, 0); p.redrawn(); assert.equal(line(nav).moves.length, 1); assert.ok(!p.html.classList.contains('bu-calm'));
});
