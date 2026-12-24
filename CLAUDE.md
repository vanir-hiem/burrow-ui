# burrow-ui

The shared look of the Burrow apps. Plain CSS and JS, no dependencies, no build step. Public repo: nothing personal, no game art.

- Check a change with `npm test`, then open demo.html and look at it in Burrow, Daylight, Glass and Notebook. `check.page` (check.js) gives `[]` there, and eight lines on test/broken.html.
- Only add what at least two apps use. Page layouts stay in the apps.
- A skin only sets `--bu-*` values. Parts name no colour of their own. Keep every rule inside `@layer burrow`, with no `!important`.
- Content is never boxed and nothing is a pill. Apps run `check.js` over their files and pages, so a change to a class or `--bu-` name breaks them: list it in "Moving an app" in the README.
- Releases: bump `version` in package.json, add a CHANGELOG.md entry, tag `vX.Y.Z`. Apps pin by tag.
