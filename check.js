// Finds what would bring the old look back: in an app's files (files) and in its running page (page).
// const check = require('burrow-ui/check.js'). A line of a file that holds bu-allow is skipped.

// texts: { 'panel/panel.css': '…' }, css: the text of the package's own burrow-ui.css. Gives one line per finding.
function files(texts, css) {
  // whatever starts with bu- or --bu-: class names and values. Not data-bu-…, and a name that ends in - is only being put together
  const NAME = /(?<![\w-])(?:--)?bu-[\w-]*/g;
  const known = new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').match(NAME), 'bu-glide', 'bu-leave']); // the last two: what burrow-ui.js calls its animations
  // a radius, or a custom property, and what it is set to: in css, in a style="…", or set by a script
  const SET = /(border(?:-(?:top|bottom|start|end)-(?:left|right|start|end))?-radius|border(?:(?:Top|Bottom|Start|End)(?:Left|Right|Start|End))?Radius|(?<![\w-])--[\w-]+)["'`]?\s*(?::|=(?!=)|,(?=\s*["'`]))\s*["'`]?((?:[^;{}"'`,()<>\n]|\((?:[^()\n]|\([^()\n]*\))*\))*)/g;
  const pill = (value, plain) => /infinity/.test(value)
    || (plain && /^[\d.\s]+$/.test(value) && value.split(/\s+/).some((n) => +n >= 40)) // borderRadius: 999 in a script
    || [...value.matchAll(/(?<![\w.-])(\d*\.?\d+(?:e\d+)?)(px|rem|em|%|vmax|vmin|vw|vh)(?![\w.])/g)]
      .some(([, n, unit]) => (unit === '%' ? n > 50 : n * ({ px: 1, rem: 16, em: 16 }[unit] || 10) >= 40));

  const read = Object.entries(texts).map(([file, text]) => {
    const t = String(text).replace(/^.*bu-allow.*$/gm, '');
    return { file, t, set: [...t.matchAll(SET)], line: (i) => t.slice(0, i).split('\n').length };
  });
  // the custom properties that hold a radius: by their name, or because a radius (or one of these) uses them
  const radii = new Set(), sets = [...read.flatMap((r) => r.set), ...css.matchAll(SET)];
  const isRadius = (name) => !name.startsWith('--') || radii.has(name) || /radius|^--bu-r(-|$)/i.test(name);
  for (let size = -1; size < radii.size;) {
    size = radii.size;
    for (const [, name, value] of sets) if (isRadius(name)) for (const [, used] of value.matchAll(/var\(\s*(--[\w-]+)/g)) radii.add(used);
  }

  return read.flatMap(({ file, t, set, line }) => {
    const found = [], say = (i, what) => found.push([line(i), what]);
    for (const m of t.matchAll(NAME)) if (!m[0].endsWith('-') && !known.has(m[0])) say(m.index, `${m[0]} is not in the package`);
    for (const m of set) {
      const [, name, value] = m, own = name.startsWith('--');
      if (isRadius(name) && pill(value.trim(), !own)) say(m.index, own ? `${name}:${value.trim()} makes a pill` : `${name} ${value.trim()} is a pill`);
    }
    for (const m of t.matchAll(/Segoe UI/gi)) say(m.index, 'Segoe UI');
    return found.sort((a, b) => a[0] - b[0]).map(([n, what]) => `${file}:${n}: ${what}`);
  });
}

// What is wrong with the page as a person sees it now. It only reads, and uses no names from outside,
// so an app can run its text inside its own page, over the debugging port: `(${check.page})()`
// shortcut: looks at one document, not into frames or shadow roots and not at ::before and ::after; run it in each frame.
function page() {
  const root = document.documentElement, all = document.body ? [...document.body.querySelectorAll('*')] : [];
  const out = new Set();
  const where = (e) => {
    const c = (e.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).map((n) => '.' + n).join('');
    return `${e.localName}${c} "${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)}"`;
  };
  const say = (what, e) => out.add(`${what}: ${where(e)}`);
  const there = (e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && !e.closest('[inert]');
  // there, with a size, not pressed flat or clipped away, and not parked off the screen for screen readers
  const seen = (e) => {
    if (!there(e)) return false;
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let a = e; a && a !== document.body && a !== root; a = a.parentElement) {
      const s = getComputedStyle(a), q = a === e ? r : a.getBoundingClientRect();
      if ((s.overflowX !== 'visible' && q.width <= 1) || (s.overflowY !== 'visible' && q.height <= 1)) return false;
      if (/inset\((50|100)%/.test(s.clipPath) || /^rect\((0px|1px)(, \1){3}\)$/.test(s.clip)) return false;
      if (s.position === 'absolute' || s.position === 'fixed') if (q.right + window.scrollX <= 0 || q.bottom + window.scrollY <= 0) return false;
      if (s.position === 'fixed' && (q.left >= root.clientWidth || q.top >= root.clientHeight)) return false;
    }
    return true;
  };
  const shows = (colour) => colour !== 'transparent' && !/^rgba\(.*, 0\)$|\/ 0\)$/.test(colour);
  const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
  const border = (s, side) => parseFloat(s[`border${side}Width`]) > 0 && !/none|hidden/.test(s[`border${side}Style`]) && shows(s[`border${side}Color`]);
  // an edge all the way round: a border, or an outline or a thin line of shadow that is not there to show the focus
  const edged = (e, s) => SIDES.every((side) => border(s, side))
    || (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 && shows(s.outlineColor) && !e.matches(':focus-within'))
    || (s.boxShadow !== 'none' && !e.matches(':focus-visible') && s.boxShadow.split(/,(?![^(]*\))/).some((layer) => {
      const colour = layer.match(/[a-z-]+\([^)]*\)/)?.[0] || '';
      const [x, y, blur, spread = 0] = (layer.replace(colour, '').match(/-?[\d.]+px/g) || []).map(parseFloat);
      return shows(colour) && spread > Math.abs(x) && spread > Math.abs(y) && spread <= 4 && blur <= 2;
    }));
  const box = (e) => { const r = e.getBoundingClientRect(); return r.width >= 8 && r.height >= 8 && edged(e, getComputedStyle(e)); };

  // the window's own frame is not a box
  const frame = (e) => { const r = e.getBoundingClientRect(); return r.width >= root.clientWidth - 4 && r.height >= root.clientHeight - 4; };

  // what may have an edge: buttons, fields (tick boxes, switches), pictures, what floats, and real objects with what is in them
  const MAY = `button,summary,.bu-btn,.bu-btn2,.bu-btn3,[role=button],
    input,select,textarea,.bu-field,[contenteditable]:not([contenteditable=false]),[role=textbox],[role=searchbox],[role=combobox],[role=checkbox],[role=radio],[role=switch],[role=slider],
    img,picture,video,canvas,svg,iframe,
    .bu-menu,.bu-pop,.bu-msg,dialog,[popover],[role=dialog],[role=alertdialog],[role=menu],[role=listbox],[role=tooltip],
    [data-bu-object],[data-bu-object] *`;
  const POPUP = '.bu-menu,.bu-pop,.bu-msg,dialog,[popover],[role=dialog],[role=alertdialog],[role=menu]';
  const filled = [];
  for (const e of all) {
    if (e.localName === 'img') {
      // without a size too: a broken picture with alt="" takes no room at all
      if (e.getAttribute('src') && e.complete && !e.naturalWidth && !e.naturalHeight && there(e)) out.add(`broken picture: ${where(e)} ${e.getAttribute('src').slice(-60)}`);
    }
    if (!seen(e)) continue;
    const s = getComputedStyle(e), r = e.getBoundingClientRect();

    if (!e.matches(MAY) && !frame(e) && box(e)) {
      let a = e.parentElement;
      while (a && a !== document.body && (frame(a) || !box(a))) a = a.parentElement;
      say(a && a !== document.body ? 'box in a box' : 'box', e);
    }

    const corners = [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map((c) => c.split(' '));
    if (corners.some((c) => c.some((n) => (n.endsWith('%') ? parseFloat(n) > 50 : n.endsWith('px') && parseFloat(n) >= 40)))) {
      const half = r.width / 2 - 1, circle = Math.abs(r.width - r.height) <= 1 && corners.every((c) => c.every((n) => parseFloat(n) >= (n.endsWith('%') ? 50 : half)));
      // corners only show on something that is painted
      if (!circle && (shows(s.backgroundColor) || s.backgroundImage !== 'none' || s.boxShadow !== 'none' || s.overflowX !== 'visible'
        || e.matches('img,video,canvas,iframe') || edged(e, s) || SIDES.some((side) => border(s, side)))) say('pill', e);
    }

    if (e.matches('.bu-btn') && !e.closest(POPUP)) filled.push(e);

    // words cut off: only what holds words itself and hides the end of them
    if (!e.matches('input,select,textarea,option') && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) {
      const across = /hidden|clip/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1 && s.textOverflow !== 'ellipsis';
      const down = /hidden|clip/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 4 && s.webkitLineClamp === 'none';
      if (e.clientWidth && (across || down)) say('cut off', e);
    }

    // the game's font is drawn for 16px and its double
    if (/^["']?RuneScape/i.test(s.fontFamily) && !['16px', '32px', '0px'].includes(s.fontSize)
      && (e.matches('input,select,textarea') || [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()))) say(`game font at ${s.fontSize}`, e);
  }
  filled.slice(1).forEach((e) => say(`more than one filled button (${filled.length})`, e));
  for (const e of [root, ...all.filter((a) => a.localName === 'main' && /auto|scroll|hidden/.test(getComputedStyle(a).overflowX) && seen(a))])
    if (e.scrollWidth > e.clientWidth + 1) out.add(`wider than its window by ${e.scrollWidth - e.clientWidth}px: ${e === root ? 'the page' : where(e)}`);
  return [...out];
}

module.exports = { files, page };
