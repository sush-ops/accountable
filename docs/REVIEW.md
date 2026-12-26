# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches spec.md and plan.md:** the change does what those documents say, with nothing missing and nothing extra.
- **Undescribed behaviour:** flag any code, endpoint, or UI behaviour that `spec.md` does not describe.
- **Standards:** the change follows the rules in `docs/STANDARDS.md`.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.

---

## Review log — mvp branch (2026-12-21)

### Important (both fixed before merge)

**1. Sort tie-breaking inverted — deal timeline and dashboard recent activity**
Both `backend/app/deals/service.py` and `backend/app/dashboard/service.py` used
`sort(key=lambda x: (x["at"], -x["id"]), reverse=True)`, which produces `id ASC` on ties
instead of the required `id DESC`. Activities and stage changes created in the same request
share the same `occurred_at` and would flip order on every render.
*Fix:* removed the negation — `key=lambda x: (x["at"], x["id"]), reverse=True`.

**2. `update_deal()` could leave `probability_overridden = True` after a stage change**
`update_deal()` handled stage changes inline and, when the caller sent a non-default
probability alongside a new stage, set `probability_overridden = True`. The spec states the
flag is "cleared whenever the stage changes." `change_stage()` correctly always resets to the
default probability and clears the flag; `update_deal()` did not.
*Fix:* `update_deal()` now unconditionally calls `default_probability(new_stage)` and sets
`overridden = False` on any stage change, matching `change_stage()`.
New tests added: `test_put_stage_change_clears_probability_overridden`,
`test_put_stage_change_inserts_stage_change_row`,
`test_position_patch_cross_column_clears_probability_overridden`,
`test_timeline_tie_breaking_id_desc`.

### Nits (addressed)

1. **Premature truncation in pipeline `expected_revenue` totals** —
   `dashboard/service.py` used `sum(int(v * p) …)`, truncating each product before summing.
   Plan §3.1 says "sum the unrounded products first, round once at the end."
   *Fix:* changed to `sum(v * p …)`.

2. **Missing gap-renumber test** — `test_deals.py` had no test for the `gap < 1e-9` renumber
   path. Plan §7 proof table lists it as required.
   *Fix:* `test_pipeline_position_renumber_on_tiny_gap` added.

3. **`recent_activity` loads full tables before slicing to 20** — all rows from three tables
   are fetched into Python memory before sorting and slicing. Plan describes this as a SQL
   `UNION … ORDER BY … LIMIT 20`. Harmless at seed-data scale; left as a future clean-up.

---

## Review log — dark-mode branch (2026-12-26)

### Important (both fixed before merge)

**1. Dark mode token values did not match spec §6.2**
Initial build used `#0d1117` / `#161c27` for page background and surface instead of the
spec-mandated `#04232E` / `#073B4C` (Midnight). Ink color was `#dee6ed` instead of `#cdd8db`.
All muted/faint/segmented/status variants derived from the wrong base were also wrong.
*Fix:* corrected all dark-mode token values to match spec §6.2 exactly.

**2. Chart theming bypassed CSS tokens**
`DashboardPage.tsx` imported `useTheme()` and switched Recharts grid/tick colors via JS
(`isDark ? 'rgba(224,238,242,.08)' : 'rgba(7,59,76,.06)'`). Recharts renders SVG
presentation attributes which CSS variables on React props cannot override, so the charts
would have stayed light-coloured in dark mode. Plan phase 3 called for CSS-token-driven
overrides, not JS-side detection.
*Fix:* added `--chart-grid` / `--chart-tick` tokens to both `:root` and `[data-theme="dark"]`
blocks in `tokens.css`; added CSS cascade overrides in `global.css` targeting
`.recharts-cartesian-grid-horizontal line` and `.recharts-cartesian-axis-tick-value`. Removed
`useTheme()` import and `isDark` logic from `DashboardPage.tsx`.

### Nits (addressed)

1. **`useEffect` → `useLayoutEffect` for `data-theme` application** — `useEffect` fires after
   paint, causing a flash of the light theme on first render before the dark theme applies.
   `useLayoutEffect` runs synchronously before the browser paints, eliminating the flash.
   *Fix:* changed `useEffect` to `useLayoutEffect` in `frontend/src/lib/theme.ts`.
