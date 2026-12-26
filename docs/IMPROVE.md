# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead.
3. Remove anything out of date.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Lessons from past rounds

**dark-mode (Dec 2026)**
- When a build uses hardcoded colors or sizes, cross-check every value against `spec.md` before committing — mismatches consistently survive a first pass and are caught only in review.
- Recharts renders chart colors as SVG presentation attributes, not CSS `style` props. CSS variables passed via React props do not override them. The correct pattern is CSS cascade overrides in `global.css` targeting Recharts class selectors, backed by tokens in `tokens.css`.
- For any hook that mutates the DOM on first render (theme, `data-*` attributes), use `useLayoutEffect` not `useEffect` to avoid a flash of the previous state before paint.
