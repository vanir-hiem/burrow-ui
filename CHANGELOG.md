# Changelog

## 1.2.0 (2026-12-27)
- Six dark gradients behind Glass: Noir, and Ember with its glow in four more colours, Amber, Jade, Cobalt and Amethyst.
- Every look with a gradient flows slowly: Glass, Sunrise, Lilac, Dusk and Midnight. `calm` and the computer's own setting for
  less movement hold it still.
- Sunrise has plum words, buttons and marks on a paler sky. It was brown and orange on orange.
- `bu-pick`: a drop-down list drawn like a menu, for the list of looks.

## 1.1.0 (2026-12-25)
- Glass lies over a gradient the owner picks: Aurora, Sunset or Tide. `BurrowUI.setGlass(back, clear)`, the list
  `BurrowUI.BACKS`, and swatches with `data-bu-glass`. Without a call it is Aurora.
- Clear glass: a lighter tint, the second argument of `setGlass`.
- In Glass the quiet words, the accent and the marks are lighter, so they can be read on every gradient, also on a row that is
  chosen or pointed at.
- Removed: `data-bu-see-through`. Showing the desktop behind Glass broke the title bar of maximized windows. No app used it.

## 1.0.0 (2026-12-24)
The new look: no pills, no boxes in boxes, one line that shows where you are. An app has to move its markup over: see
"Moving an app to 1.0" in the README.

New:
- Two looks, Burrow and Daylight, listed first. Glass is one darker sheet that stays readable over a white window.
- Atkinson Hyperlegible and Literata, in `fonts`, in place of Segoe UI.
- Parts: the thread, side bar, page bar, the opening sentence, sections, figures, rows, tables, states, settings lines,
  tick boxes, swatches, folds and the pane beside a list.
- Movement: the thread glides, folds and the pane open in one glide, rows leave and come back, lists change order.
  `fold`, `detail`, `message`, `leave`, `enter`, `glide` and `readColour`.
- `layout.js`: the rules for arranging panels on a grid.
- `check.js`: finds the old shapes in an app's files and in its running pages.

Removed:
- `bu-card`, `bu-chip`, `bu-ok`, `bu-warn` and `bu-bad`.
- The outline and its wave, with the options `wave`, `ripple` and `parts`.
- `--bu-wave`, `--bu-lit`, `--bu-ok-bg`, `--bu-warn-bg`, `--bu-bad-bg`, `--bu-state` and `--bu-state-bg`.

Changed:
- `bu-tabs` are words over a rule, `bu-row` is a line in a list, every corner is 6px.
- The magnetic pull is off unless asked for. A thread colour of `#3ef0ff` or black means the look's own.
- A chosen thread colour that would be hard to see in a look (under 3:1) is shown deeper or lighter there.

## 0.3.0 (2026-12-23)
- `ripple: false` keeps the outline but stops its wave, so an app can offer the two separately. `wave: false` still takes the outline away.
- A still outline is drawn clearly. It was a faint hairline, also with reduced motion.
- A black outline gets its darker line from here, so an app no longer needs a rule for it.

## 0.2.0 (2026-12-21)
- `BurrowUI.start({ parts, pull, card })`: an app that keeps its own class names can say what the wave goes round, what leans toward the pointer and which of those are cards.

## 0.1.0 (2026-12-21)
First version.
- Nine skins: Classic, Dark, Sunrise, Lilac, Dusk, Midnight, Glass, Paper and Notebook.
- Parts: buttons, tabs, cards, rows, bars, fields, switches, chips, progress bars, menus, pop-ups and messages.
- Movement: the wave outline, the magnetic pull and page changes, all still when the computer asks for less motion.
- Icons from Feather.
