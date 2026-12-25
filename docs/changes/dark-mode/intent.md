# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A toggle at the bottom of the sidebar switches every page between light and dark mode.

## Constraints

- Light mode stays the default, and the app remembers the choice after a reload.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- The charts follow the mode too.
- No new dependencies.
- Dark mode surfaces: page background `#04232E`, panels/cards `#073B4C` (Midnight).

## Not in this change

- Following the device's own dark mode setting.

## Success criteria

1. npm run check passes.
2. The toggle works on every page, and the choice is remembered after a reload.
3. Two tests check that the choice is remembered: a Vitest unit test (localStorage read/write) and a Playwright e2e test (toggle → reload → verify).
4. Text is easy to read in both modes.
