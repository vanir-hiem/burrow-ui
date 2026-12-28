# burrow-ui

The shared look of the Burrow apps: one set of skins, type, buttons, tabs, rows, movement and icons, so every app looks
like part of the same family and a fix to the look is made once.

Plain CSS and JavaScript with **no dependencies and no build step**. It works from a file, in Electron, in a browser
and in a web view. Needs Chromium 123 or newer (or Firefox 120, Safari 17.5).

Open [demo.html](demo.html) to see every part in every skin.

## Install
Each app names the version it uses, so a change here never reaches an app until that app chooses to update:

```json
"dependencies": { "burrow-ui": "github:vanir-hiem/burrow-ui#v1.1.0" }
```

An app that doesn't use npm copies `burrow-ui.css`, `burrow-ui.js`, `icons.js`, `LICENSE-feather.txt` and the
`fonts` folder from the tagged version when it is built, plus `layout.js` or `check.js` if it uses them. The folder stays
beside the css.

## Use

```html
<html data-bu-skin="classic">
<link rel="stylesheet" href="node_modules/burrow-ui/burrow-ui.css">
<link rel="stylesheet" href="app.css">

<button class="bu-btn">Save</button> <button class="bu-btn3">Cancel</button>

<script src="node_modules/burrow-ui/burrow-ui.js"></script>
<script src="node_modules/burrow-ui/icons.js"></script>
<script>
  BurrowUI.setSkin('midnight');                      // an unknown name gives Classic
  BurrowUI.start({ colour: '#ff4fd8' });             // movement; later: BurrowUI.set({ calm: true })
  button.innerHTML = BurrowUI.icon('bell') + 'Alerts';
</script>
```

The CSS works on its own: without `BurrowUI.start()` the current tab has a still line and nothing glides between places.

## Skins
`burrow`, `daylight`, `classic`, `dark`, `sunrise`, `lilac`, `dusk`, `midnight`, `glass`, `paper`,
`notebook`. A skin only sets values (`--bu-page`, `--bu-card`, `--bu-ink`, `--bu-main`, …); the parts never know which
one is on. Paper and Notebook follow the computer's light or dark setting.

Glass lies over a gradient: `aurora`, `sunset`, `tide`, `noir`, `ember`, `amber`, `jade`, `cobalt` or `amethyst`, named in `BurrowUI.BACKS`. `BurrowUI.setGlass('tide', true)` picks
one, and `true` gives a lighter tint, so more of the colour shows. It can be called in any look; only Glass shows it. An app
offers both next to its list of looks, while Glass is on: a `bu-swatches` of buttons with `data-bu-glass="tide"`, which draw
the gradient themselves, under "Behind the glass", and a switch called "Clear glass".

Do not make a window see-through to show the desktop behind Glass. With Electron's acrylic a maximized window gets a white
title bar that is cut off, and the desktop only shows while the window has the focus.

## Parts
Four shapes, four jobs: a button does something, plain words go somewhere, a tick box or switch chooses, and a mark with
words states a fact. Content is never boxed: a section is space and a rule, a list is rows. Only what floats, a field or a
button has an edge on every side.

| Class | What it is | What it answers to |
| --- | --- | --- |
| `bu-btn`, `bu-btn2`, `bu-btn3` | Filled button (one on a page at a time), edged button, words only. `bu-big` is taller, `bu-sq` is square, for an icon | `aria-pressed="true"` on the last two, `disabled` |
| `bu-tabs` around `bu-tab` | Words over a rule. With `bu-in` added it has no rule and sits in a line of words. A count goes in a `<b>` | The current one has `aria-current` or `aria-selected="true"` |
| `bu-thread` | The line that marks where you are. The script adds it to anything with `data-bu-nav`; without one the current tab draws a still line in the same place | Nothing: it finds the current item by itself. See [The thread](#the-thread) |
| `bu-bar` | An app's side bar or top bar. With a `data-bu-nav="y"` list in it, it is a side bar and hands its own colours to the parts inside | In that list `bu-tab` and `bu-fold` are centred words, and `bu-end` goes to the bottom |
| `bu-pagebar` | A page's own bar: title and tabs left, `bu-end` right | |
| `bu-say` | The sentence a page opens with. Its links are underlined | |
| `bu-sec` | A section. Its `h2` can hold a `small` and a `bu-end` | |
| `bu-figs` | A line of figures: `<div><b>412</b><small>books</small></div>` | |
| `bu-rows` around `bu-row` | A list. A row holds a mark, picture or tick box if it has one, then a `div` or `span` with the words (`b`, `small`), then one thing at the end, such as `bu-acts` with its buttons. In a list under 620px wide the buttons drop under the words. A list fills its column, so do not put one in a box that shrinks to fit | `tabindex="0"`: it can be opened. `aria-current="true"`: it is open |
| `bu-table` | A table with rules. `data-num` on a cell puts figures to the right | The same two, on a `tr` |
| `bu-state` | A mark and words. Without words it is only the mark, so say the state in the words beside it | `data-s`: `ok` round, `warn` triangle, `bad` diamond, `off` ring, `run` breathing |
| `bu-opt` | One line of settings: a `<label>` or `<div>` with a `span` of words on the left, with a `small` if it needs one, and one control on the right. It has no inset and no rule, so it fits in a fold; the space between lines is the app's | |
| `bu-check` | A `<label>` around a tick box or radio button and a `span` | `:checked`, `disabled` |
| `bu-switch` | `<input type="checkbox" role="switch">` | `:checked`, `disabled` |
| `bu-field` | Text box, list or text area | `disabled` |
| `bu-pick` | On a `<select class="bu-field">`: its list opens as a menu in the look's own colours. An older browser shows its own list | `disabled` |
| `bu-meter` | Progress: `<div class="bu-meter"><i style="width:60%"></i></div>` | |
| `bu-swatches` | Buttons that each show a colour, given as their own `background`, or a gradient for Glass, given as `data-bu-glass`. One without either shows the look's own thread colour | `aria-pressed="true"` |
| `bu-fold` around `bu-head` and `bu-body` | Opens in one glide. `bu-head` is a button and may hold a `small`; `bu-body` comes right after it and holds one element. Padding goes on what is inside that element | `aria-expanded` on `bu-head`, nothing else. `data-bu-one` on the list: one open at a time |
| `bu-detail` | The pane beside a list: the last thing in a flex row, or in an `auto` grid column. Holds one element. It is `--bu-detail-w` wide (330px), which a page can set for itself. Under 760px it lies over the page | `data-open` |
| `bu-menu` | A menu of buttons or links. Inside `bu-acts` or `bu-end` it opens under them, on the right | `hidden` |
| `bu-pop` | A pop-up: `<dialog>` | `showModal()` |
| `bu-msg` | A message at the bottom of the window: words, and a button if it can be undone. `BurrowUI.message()` makes it, inside a `role="status"` | `data-open` |
| `bu-page` | A page, or what is new in a pane: it rises in when it is shown | |
| `bu-title`, `bu-quiet` | A heading, sized by the bar, pane or pop-up it is in; quieter words | |

`hidden` hides any part. A state colours the mark, never the words.

### The thread
Put `data-bu-nav` on what holds the tabs, or `data-bu-nav="y"` on a side bar's list, and mark the current one with
`aria-current` or `aria-selected="true"`. There is nothing to call: the thread glides when that changes, stays on its item
when a size changes or a fold moves it, and marks the `bu-head` when the item is in a closed fold.

A list can be drawn again with `innerHTML` as often as you like. Keep the element that has `data-bu-nav` and redraw what is in
it: then the thread still knows where it was, and glides if the redraw made another item the current one.

## Movement
Everything that moves shows what just changed. All of it stops when the computer asks for less motion, or with
`BurrowUI.set({ calm: true })`: then everything jumps to where it ends up.
The looks with a gradient (Glass, Sunrise, Lilac, Dusk, Midnight) flow slowly, and `calm` holds that still too. It is drawn on
`<html>`'s `::before` and `::after`, behind the page: anything an app paints with `--bu-page` on top of it stands still.

`start()` and `set()` take the same options. An option keeps its value until it is set again, and a name they do not know is
ignored. `set()` gives back the options as they are now.

| Option | What it does |
| --- | --- |
| `calm` | `true`: no movement. Puts `bu-calm` on `<html>` |
| `colour` | The owner's own thread colour, as `#rrggbb`. Goes to `--bu-here-set` on `<html>`. Where it would be under 3:1 in the current look the thread shows it deeper or lighter (same hue), in the page and the side bar each; the value you passed stays as it is. An app that sets `--bu-here-set` itself gets it as it is. An app that passes `colour` should change it through `start` or `set` too: the fitted value wins over a `--bu-here-set` written later. `''` is the look's own, and so are `#3ef0ff` (the default before 1.0) and black, which a dark look hides. `BurrowUI.readColour(value)` gives what will be used |
| `magnetic` | `true`: buttons and tabs near the pointer lean toward it. Off by default. Put `data-bu-still` on anything that should never lean, such as a page someone is writing on |
| `pull`, `card` | For an app with its own class names: what leans, and which of those are cards |

| Call | What it does |
| --- | --- |
| `fold(head, open)` | Opens or closes the fold of this `bu-head`; without `open` it switches. With `data-bu-one` on the list the others close |
| `detail(main, node, row)` | Shows `node` in the `bu-detail` right after `main`, and marks the row. Without a `bu-detail` there it makes one. `detail(main, null)` closes it, and so does Esc; focus that was in it goes back to the row. Focus that is in it stays in it when the content changes. In a narrow window, where the pane covers the page, it takes the focus when it opens |
| `message(text, { undo, label })` | Says something for 2.6 seconds. With `undo`, a function, it has a button and stays 6 seconds, and as long as the pointer or the focus is on it |
| `leave(el)` | A row folds away and is removed. Focus that was in it goes to the next row, or to the one before. Gives a promise |
| `enter(el)` | A row that was just put in unfolds. It also takes back a row that is still leaving |
| `glide(box, change)` | `change()` puts the children of `box` in another order, and they glide there |
| `thread(nav, jump)` | Measures a thread again by hand. Hardly ever needed. With `jump` it does not glide |

- Keep the element that has `data-bu-nav` when you draw a page again, and only redraw what is in it. A new one starts with a
  new thread, which cannot glide.
- Close a pop-up before you show a message with Undo. The message lies under an open pop-up, where nobody can press it.
- Esc leaves the pane alone while a `<dialog>`, a `[popover]` or a `bu-menu` is open. An app that uses it for something else
  on top calls `preventDefault()` or `stopPropagation()`.
- A table row cannot get lower than its words, so in a `bu-table` `leave` and `enter` only fade.

The line round what you tab to keeps the look's accent, so it can be seen whatever colour the thread has.

## The checker
`check.js` fails on what would bring the old look back. It has two halves.

**The files**, in a Node test. Give it the app's own css, html and js, not the package's and not other people's:

```js
const check = require('burrow-ui/check.js');
const texts = Object.fromEntries(['panel/panel.css', 'panel/panel.js', 'panel/index.html'].map((f) => [f, fs.readFileSync(f, 'utf8')]));
assert.deepEqual(check.files(texts, fs.readFileSync(require.resolve('burrow-ui/burrow-ui.css'), 'utf8')), []);
```

It reports, with file and line: a `bu-` class or `--bu-` name the package does not have (an app does not make up its own,
so give yours another prefix), a `border-radius` of 40px or more, written directly or through a custom property
(`999px`, `99em`, `100vmax` and `100%` count, `50%` does not), and the words `Segoe UI`. A line that holds `bu-allow` is
skipped. Comments are read like everything else.

**The running page**, with every page of the app open in turn. `check.page` uses nothing from outside itself, so its text
can be sent over the debugging port, past a strict Content-Security-Policy:

```js
const found = await evaluate(`(${check.page})()`); // [] when there is nothing
```

It looks at what a person can see, changes nothing, and reports, with the tag, classes and first words of each:

- a box: an edge on all four sides, and "box in a box" when it sits in another. Buttons (also a link or label with a
  `bu-btn` class), fields, tick boxes, switches, pictures, menus, pop-ups and messages may have one (a menu or tooltip of
  the app's own says so with its `role`), and so may a real object such as a camera picture or a sheet of paper, marked
  `data-bu-object`, with everything in it. A field the app builds from several parts carries `bu-field` on its edge. A
  focus outline is not an edge, and neither is the edge of the window
- a pill: corners of 40px or more on something painted that is not a circle
- more than one `bu-btn` outside an open pop-up or menu
- words cut off without an ellipsis
- a page, or a scrolling `main`, wider than its window
- a broken picture
- the game's font (RuneScape) at a size other than 16px or 32px

It does not look into frames or shadow roots, so run it in each frame. [test/broken.html](test/broken.html) breaks each
rule once.

## Moving an app to 1.0
Pin the new version, add the `files` test above, and work through what it lists.

| Before | Now |
| --- | --- |
| `bu-card` | A section: `bu-sec` with an `h2`. A list of cards: `bu-rows`. A real object: the app's own class and `data-bu-object` |
| `bu-row` on its own, as a small box | `bu-row` inside `bu-rows`: a mark, the words in a `div`, one thing at the end |
| `bu-chip` that states something | `bu-state` with `data-s` |
| `bu-chip` that filters or chooses one | `bu-tabs bu-in` of `bu-tab`, the chosen one with `aria-current` |
| `bu-chip` that switches on and off | `bu-check`, or `bu-switch` |
| `bu-ok`, `bu-warn`, `bu-bad` | `<i class="bu-state" data-s="ok">` (`warn`, `bad`). The words keep their own colour |
| `bu-tabs` as a pill of buttons | The same classes, now words over a rule. Add `data-bu-nav` for the thread |
| Own side bar | `bu-bar` with a `data-bu-nav="y"` list in it |
| Own fold, side pane or toast | `bu-fold`, `bu-detail`, `BurrowUI.message()` |

**Values that went:** `--bu-wave`, `--bu-lit`, `--bu-state`, `--bu-state-bg`, and the `-bg` background of `ok`, `warn` and
`bad`. The thread's colour is `--bu-here`. The fonts come from `--bu-font` and `--bu-read`.

**Options that went:** `wave`, `ripple` and `parts`. There is no outline round what you point at, so Settings keeps look,
"The thread's colour", "No movement" and "Magnetic pull". Old saved values may still be passed in: they are ignored.
`magnetic` is now off unless asked for.

**Kept settings:** an existing install keeps its look and colour. A fresh one starts with look `burrow` and the pull off.

## Overruling it
Every rule sits in the cascade layer `burrow`, so any plain rule in the app wins and nobody needs `!important`. That
cuts both ways: a blanket rule like `*{padding:0}` or `button{border:0}` in the app also wins. Remove those when an app
moves over.

## What stays out
Page layouts, anything only one app uses, and anything personal. Settings, keys and alerts belong to
[burrow-core](https://github.com/vanir-hiem/burrow-core). The reasons are in
[docs/decisions/0001-shared-look.md](docs/decisions/0001-shared-look.md).

## Tests

```
npm test
```

They check that words are readable (4.5:1 or better) in every skin, with Glass measured on the brightest colour of each gradient, that no rule
can stop an app from overruling it, how everything that moves behaves, how panels are arranged and what the checker
reports in files.

## How this was built
I directed Claude Code (an AI coding agent), chose the look from a mock-up of all the apps side by side, and set the
rules above.

## License
MIT. The icon shapes are from [Feather](https://feathericons.com), also MIT: see [LICENSE-feather.txt](LICENSE-feather.txt).
The typefaces, Atkinson Hyperlegible and Literata, are under the SIL Open Font License: see the two licences in
[fonts](fonts).

## Arranging panels
`layout.js` holds the rules for panels on a grid that people move and resize: nothing overlaps, leaves the grid or gets
smaller than its least size. Load it with `<script src="layout.js"></script>` (before or after `burrow-ui.js`) or
`require('burrow-ui/layout.js')`.

```js
const makeLayout = BurrowUI.makeLayout; // or the require above
const L = makeLayout({ W: 24, H: 52, USUAL: { day: [0, 0, 24, 8] }, MIN: { day: [10, 4] } });
```

A layout is `{ id: [left, top, right, bottom] }`. `USUAL` holds the usual places, `MIN` the least `[width, height]`
(4 by 4 for an id it does not name). `move(l, id, x, y, over)`, `pull(l, id, side, line)`, `hide(l, id)` and
`show(l, id, old)` give a new layout and leave `l` alone.

- `move` gives `null` when the panel cannot go there.
- `show` puts a panel back at `old` (its usual place when left out, so an id with no usual place needs `old`), and
  neighbours give that space back. If they cannot, it uses the biggest free spot, no larger than the usual size (or
  `old`'s, but never under the least size). When there is no room it gives `null`: say "No room. Make another panel smaller first."
- `pack(l, was)` makes the list to save, hidden panels included, and `unpack(list, known)` reads it back as
  `{ lay, was }`, or `null` when it does not fit. Pass in `known` every id the page has now, when panels come and go.
