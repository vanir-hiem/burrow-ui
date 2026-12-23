# 0001: One shared look for the Burrow apps

- **Status:** accepted
- **Date:** 2026-12-20

## Context
The Burrow apps grew from one desktop app, and each took a copy of its look. Glass alone had been copied nine times and
drawn seven different ways. A change to a button had to be made in every app, and usually wasn't.

## Decision
- One small public library, pinned by version tag, like [burrow-core](https://github.com/vanir-hiem/burrow-core).
- It holds colours, skins, parts, movement and icons. Page layouts stay in each app.
- A skin only sets values. Glass is a skin like any other, not a set of overrides.
- Every rule sits in one cascade layer, so an app can overrule it without `!important`.
- The same parts everywhere, and every app opens in Glass on a fresh install (changed 2026-12-23; Burrow Server used to
  open in Paper, Burrow Writer in Notebook). Each app's Settings offers the skin, the outline, its wave and colour, and the pull.
- Game lettering and game art stay in the apps that are about the game.

## Consequences
- A change here needs a new tag, and each app moves to it when it is ready.
- Nothing personal can go in, because the library is public.
- Apps move over one at a time, Burrow Hub first.
