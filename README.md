# burrow-ui

The shared look of the Burrow apps: one set of skins, buttons, tabs, rows, movement and icons, so every app looks
like part of the same family and a fix to the look is made once.

Plain CSS and JavaScript with **no dependencies and no build step**. It works from a file, in Electron, in a browser
and in a web view. Needs Chromium 123 or newer (or Firefox 120, Safari 17.5).

Open [demo.html](demo.html) to see every part in every skin.

## Install
Each app names the version it uses, so a change here never reaches an app until that app chooses to update:

```json
"dependencies": { "burrow-ui": "github:vanir-hiem/burrow-ui#v0.3.0" }
```

An app that doesn't use npm copies `burrow-ui.css`, `burrow-ui.js`, `icons.js`, `LICENSE-feather.txt` and the
`fonts` folder from the tagged version when it is built. The folder stays beside the css.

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
  BurrowUI.start({ magnetic: true });                // movement; later: BurrowUI.set({ magnetic: false })
  button.innerHTML = BurrowUI.icon('bell') + 'Alerts';
</script>
```

An app that keeps its own class names says what leans toward the pointer, and which of those are cards:
`BurrowUI.start({ pull: '.card,.key', card: '.card' })`.

The CSS works on its own. An app that wants no movement leaves out `BurrowUI.start()`.

## Skins
`burrow`, `daylight`, `classic`, `dark`, `sunrise`, `lilac`, `dusk`, `midnight`, `glass`, `paper`,
`notebook`. A skin only sets values (`--bu-page`, `--bu-card`, `--bu-ink`, `--bu-main`, …); the parts never know which
one is on. Paper and Notebook follow the computer's light or dark setting.

Glass brings its own backdrop. If the app's window really is see-through, add `data-bu-see-through` to `<html>` and the
desktop shows instead.

## Parts
Four shapes, four jobs: a button does something, plain words go somewhere, a tick box or switch chooses, and a mark with
words states a fact. Content is never boxed: a section is space and a rule, a list is rows. Only what floats, a field or a
button has an edge on every side.

| Class | What it is | What it answers to |
| --- | --- | --- |
| `bu-btn`, `bu-btn2`, `bu-btn3` | Filled button (one on a page at a time), edged button, words only. `bu-big` is taller, `bu-sq` is square, for an icon | `aria-pressed="true"` on the last two, `disabled` |
| `bu-tabs` around `bu-tab` | Words over a rule. With `bu-in` added it has no rule and sits in a line of words. A count goes in a `<b>` | The current one has `aria-current` or `aria-selected="true"` |
| `bu-thread` | The line that marks where you are. The script adds it to anything with `data-bu-nav`; without one the current tab draws a still line in the same place | Inline `transform` and `width`, or `transform` and `height` in a `data-bu-nav="y"` list. See [Placing the thread](#placing-the-thread) |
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
| `bu-meter` | Progress: `<div class="bu-meter"><i style="width:60%"></i></div>` | |
| `bu-swatches` | Buttons that each show a colour, given as their own `background`. One without shows the look's own thread colour | `aria-pressed="true"` |
| `bu-fold` around `bu-head` and `bu-body` | Opens in one glide. `bu-head` is a button and may hold a `small`; `bu-body` comes right after it and holds one element. Padding goes on what is inside that element | `aria-expanded` on `bu-head`, nothing else. `data-bu-one` on the list: one open at a time |
| `bu-detail` | The pane beside a list: the last thing in a flex row, or in an `auto` grid column. Holds one element. It is `--bu-detail-w` wide (330px), which a page can set for itself. Under 760px it lies over the page | `data-open` |
| `bu-menu` | A menu of buttons or links. Inside `bu-acts` or `bu-end` it opens under them, on the right | `hidden` |
| `bu-pop` | A pop-up: `<dialog>` | `showModal()` |
| `bu-msg` | A message at the bottom of the window: `role="status"`, words, and a button if it can be undone | `data-open` |
| `bu-page` | A page, or what is new in a pane: it rises in when it is shown | |
| `bu-title`, `bu-quiet` | A heading, sized by the bar, pane or pop-up it is in; quieter words | |

`hidden` hides any part. A state colours the mark, never the words.

### Placing the thread
For a script that places `bu-thread` itself:

- It is a direct child of the element with `data-bu-nav`, and its `transform` counts from that element's top left corner.
- Over a rule: x is the current tab's left, y is its bottom minus 1, and `width` is the tab's width.
- In a `data-bu-nav="y"` list: y is the current tab's top plus the list's `scrollTop`, and `height` is the tab's height.
- A tab in a closed fold still measures its full height. Look at `aria-expanded` on the fold's `bu-head`, and mark the head
  instead when it is not `"true"`.

## Movement
Everything that moves shows what just changed. All of it stops when the computer asks for less motion, or with `bu-calm` on
`<html>`, which is what `BurrowUI.set({ calm: true })` does. The magnetic pull leans nearby parts toward the pointer. Put
`data-bu-still` on anything that should never move, such as a page someone is writing on.

The owner's own thread colour goes in `--bu-here-set` on `<html>`. The line round what you tab to keeps the look's accent,
so it can be seen whatever colour the thread has.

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

They check that words are readable (4.5:1 or better) in every skin, with Glass measured over a white desktop, and that
no rule can stop an app from overruling it.

## How this was built
I directed Claude Code (an AI coding agent), chose the look from a mock-up of all the apps side by side, and set the
rules above.

## License
MIT. The icon shapes are from [Feather](https://feathericons.com), also MIT: see [LICENSE-feather.txt](LICENSE-feather.txt).
The typefaces, Atkinson Hyperlegible and Literata, are under the SIL Open Font License: see the two licences in
[fonts](fonts).
