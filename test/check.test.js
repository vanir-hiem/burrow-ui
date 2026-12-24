const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const rd = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const check = require('../check.js'), css = rd('burrow-ui.css');
const one = (text, name = 'a.css') => check.files({ [name]: text }, css);
const says = (text, ...want) => {
  const got = one(text);
  assert.equal(got.length, want.length, `${text} gave ${JSON.stringify(got)}`);
  want.forEach((w, i) => assert.match(got[i], w, text));
};

test('a bu- class the package does not have is reported, however it is named', () => {
  for (const t of ['<div class="bu-card">', '.x .bu-card{}', "el.classList.add('bu-card')", 'html(`<p class="${a} bu-card">`)', "el.className = 'x bu-card';", "$('.bu-card')", '#bu-card{}'])
    says(t, /bu-card is not in the package/);
  says('<span class="bu-chip bu-ok">', /bu-chip/, /bu-ok/);
});
test('a --bu- value the package does not have is reported, also one an app makes up', () => {
  says('a{color:var(--bu-lit)}', /--bu-lit is not in the package/);
  says('a{--bu-mine:1px}', /--bu-mine/);
  says("el.style.setProperty('--bu-wave', c)", /--bu-wave/);
  says('a{background:var(--bu-ok-bg)}', /--bu-ok-bg/);
});
test('a pill is reported in every way it can be written', () => {
  for (const t of [
    'a{border-radius:999px}', 'a{border-radius:40px}', 'a{border-radius: 9999px}', 'a{border-radius:99em}', 'a{border-radius:3rem}', 'a{border-radius:100vmax}', 'a{border-radius:100%}',
    'a{border-radius:6px 6px 999px 6px}', 'a{border-radius:6px / 50px}', 'a{border-top-left-radius:999px}', 'a{border-end-start-radius:999px}', 'a{-webkit-border-radius:999px}',
    'a{border-radius:var(--none,999px)}', 'a{border-radius:calc(infinity * 1px)}', 'a{border-radius:\n  999px}',
    '<i style="border-radius:999px">', "el.style.borderRadius = '999px';", 'el.style.borderTopRightRadius="50px"', "({ borderRadius: 999, width: 2 })", "el.style.setProperty('border-radius', '999px')",
    ':root{--card-radius:999px}', ':root{--bu-r:999px}', ':root{--bu-r-button: 999px}', "el.style.setProperty('--bu-r', '999px')", 'a{--pill:999px;border-radius:var(--pill)}',
    'a{--a:999px;--b:var(--a);border-radius:var(--b)}',
  ]) says(t, /pill/);
});
test('a radius kept in a value is found when another file uses it', () => {
  const got = check.files({ 'a.css': ':root{--soft:999px}', 'b.css': 'a{border-radius:var(--soft)}' }, css);
  assert.deepEqual(got, ['a.css:1: --soft:999px makes a pill']);
});
test('the words Segoe UI are reported, with the file and line', () => {
  assert.deepEqual(one('a{}\nbody{font:14px "Segoe UI",sans-serif}', 'panel/panel.css'), ['panel/panel.css:2: Segoe UI']);
});
test('a clean text gives nothing', () => {
  assert.deepEqual(check.files({
    'a.html': '<html data-bu-skin="burrow"><nav class="bu-tabs bu-in" data-bu-nav data-bu-one><button class="bu-tab" data-bu-still></button></nav><aside data-bu-object>',
    'a.css': ':root{--bu-here-set:#123456;--bu-detail-w:420px;--pad-r:48px;--own:999px}.a{border-radius:50%;width:var(--own)}.b{border-radius:var(--bu-r)}.c{border-radius:39px}.d{border-radius:calc(var(--bu-r) - 2px) 2em 0 0}.bu-btn3{margin:0}[data-bu-skin=glass]{--bu-ink:red}',
    'a.js': "b.className = i ? 'bu-btn2' : 'bu-btn';\nx = `bu-btn${n} bu-${kind} --bu-side-${k}`;\ny = 'bu-' + z;\nel.style.borderRadius = r + 'px'; if (el.style.borderRadius === '999px') {}\nel.getAnimations().filter((a) => a.id === 'bu-glide' || a.id === 'bu-leave');\nhtml.dataset.buSkin; border.borderRadius = 6;",
  }, css), []);
});
test('a line with bu-allow is skipped, and only that line', () => {
  says('a{border-radius:999px} /* bu-allow */\n.bu-card{} <!-- bu-allow -->\nb{font-family:Segoe UI} // bu-allow');
  assert.deepEqual(one('.bu-card{} /* bu-allow */\n.bu-chip{}'), ['a.css:2: bu-chip is not in the package']);
});
test("the package's own files pass", () => {
  const own = Object.fromEntries(['burrow-ui.css', 'burrow-ui.js', 'icons.js', 'layout.js', 'demo.html'].map((f) => [f, rd(f)]));
  assert.deepEqual(check.files(own, css), []);
});
test('page stands alone: its text can be run anywhere', () => {
  const made = new Function(`return (${check.page})`)();
  assert.equal(typeof made, 'function');
});
test('the checker ships with the package', () => assert.ok(JSON.parse(rd('package.json')).files.includes('check.js')));
