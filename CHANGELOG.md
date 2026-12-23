# Changelog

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
