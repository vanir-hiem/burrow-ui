# burrow-ui

The shared look of the Burrow apps: one set of skins, buttons, tabs, cards, movement and icons, so every app looks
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

<button class="bu-btn">Save</button> <button class="bu-btn2">Cancel</button>

<script src="node_modules/burrow-ui/burrow-ui.js"></script>
<script src="node_modules/burrow-ui/icons.js"></script>
<script>
  BurrowUI.setSkin('midnight');                      // an unknown name gives Classic
  BurrowUI.start({ wave: true, magnetic: true });    // movement; later: BurrowUI.set({ wave: false })
  button.innerHTML = BurrowUI.icon('bell') + 'Alerts';
</script>
```

An app that keeps its own class names tells the movement what to use:
`BurrowUI.start({ parts: '.card,button', pull: '.card', card: '.card' })`.

The CSS works on its own. An app that wants no movement leaves out `BurrowUI.start()`.

## Skins
`burrow`, `daylight`, `classic`, `dark`, `sunrise`, `lilac`, `dusk`, `midnight`, `glass`, `paper`,
`notebook`. A skin only sets values (`--bu-page`, `--bu-card`, `--bu-ink`, `--bu-main`, …); the parts never know which
one is on. Paper and Notebook follow the computer's light or dark setting.

Glass brings its own backdrop. If the app's window really is see-through, add `data-bu-see-through` to `<html>` and the
desktop shows instead.

## Parts

| Class | What it is |
| --- | --- |
| `bu-btn`, `bu-btn2` | Main button, quiet button |
| `bu-tabs` around `bu-tab` | Tabs. Mark the chosen one with `aria-selected`, `aria-pressed` or `aria-current` |
| `bu-card`, `bu-row` | Card, and a row inside it |
| `bu-bar` | Side bar or top bar. Parts inside it take the bar's own colours |
| `bu-title`, `bu-quiet` | Headings, quieter words |
| `bu-field`, `bu-switch` | Text box, list or text area; an on/off switch (`<input type="checkbox" role="switch">`) |
| `bu-chip`, `bu-meter` | Small label, progress bar (`<div class="bu-meter"><i style="width:60%"></i></div>`) |
| `bu-menu`, `bu-pop`, `bu-msg` | Menu, pop-up (`<dialog>`), message |
| `bu-ok`, `bu-warn`, `bu-bad` | Good, warning, trouble. Add to a chip, row or message |
| `bu-page` | Put on a page when it is shown: it rises in |

## Movement
The wave outline follows what you point at or tab to; the magnetic pull leans nearby parts toward the pointer. Both hold
still when the computer asks for less motion, or with `BurrowUI.set({ calm: true })`. `BurrowUI.set({ ripple: false })`
keeps the outline but stops its wave, and `wave: false` takes the outline away. Put `data-bu-still` on anything that should
never move, such as a page someone is writing on.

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
