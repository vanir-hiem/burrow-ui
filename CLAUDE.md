# burrow-ui

The shared look of the Burrow apps. Plain CSS and JS, no dependencies, no build step. Public repo: nothing personal, no game art.

- Check a change with `npm test`, then open demo.html and look at it in Classic, Sunrise, Glass and Notebook.
- Only add what at least two apps use. Page layouts stay in the apps.
- A skin only sets `--bu-*` values. Parts name no colour of their own. Keep every rule inside `@layer burrow`, with no `!important`.
- Releases: bump `version` in package.json, add a CHANGELOG.md entry, tag `vX.Y.Z`. Apps pin by tag.
