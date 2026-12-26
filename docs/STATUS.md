# Status

## Done

- `docs/intent.md` — product intent agreed
- `docs/spec.md` — MVP requirements and design spec written; updated to reflect chosen design direction
- `docs/mockups/` — three design explorations produced; **mockup-4-chosen** selected
  - Minimal 200 px sidebar, four-row dashboard layout
  - Top-down trapezoid funnel (New → Negotiation, open deals only)
  - Three-chart row: Revenue by Month · Revenue Growth (cumulative YTD) · Deals Won
  - KPI tiles with coloured left-edge accents and trend indicators
  - Activity feed with type badges; follow-up items with "Mark done"

### Phase 1 — Skeleton and three commands ✅
- Python project with uv_build, FastAPI, `GET /api/meta` with 6 stages + probabilities
- Vite + React + TypeScript frontend, all libraries installed
- Root `package.json` with workspace + all scripts (`dev`, `dev:api`, `dev:web`, `seed`, `test`, `test:backend`, `test:frontend`, `test:e2e`)
- `playwright.config.ts`: Chrome channel, 2 test-server pairs, fixed `ACCOUNTABLE_NOW`
- Smoke tests passing: pytest (meta has 6 stages), Vitest (shell renders), Playwright (loads "Accountable")

### Phase 2 — Database, tables, and business areas ✅
- All 5 SQLAlchemy Core tables in `backend/app/tables.py`
- Backend unit tests: `test_stages.py` (12 tests), `test_periods.py` (10 tests)
- Integration tests: organizations, contacts, deals, pipeline, activities, dashboard (37 tests)
- 59 backend tests total, all passing

### Phase 3 — Sample data ✅
- `backend/app/seed/generate.py`: 11 orgs, 28 contacts, 32 deals, 90 activities
- `backend/app/seed/__main__.py`: `npm run seed` wipes and reloads
- `test_seed.py`: 8 awkward dates, all stage/status checks pass

### Phase 4 — Frontend shell ✅
- Fontsource local fonts: Instrument Sans, Instrument Serif, JetBrains Mono
- `tokens.css`, `global.css` with full design token set
- `Shell.tsx`: 200px white sidebar — logo ("Account**able**" + tagline), OVERVIEW/RECORDS nav groups, icon+text nav items, Sea Green active state with left accent bar, version footer
- `lib/api.ts`, `lib/format.ts`, `lib/search.ts`, `lib/meta.ts`, `lib/mutations.ts`
- Shared components: `PageHeader`, `Panel`, `Dialog`, `Button`, `Field`, `SegmentedControl`, `Skeleton`, `EmptyState`, `DataTable`, `ConfirmDelete`, `RecordHeader`
- `features/deals/stages.ts` mirror of backend stage logic
- 25 frontend tests passing

### Phase 5 — Tables and forms ✅
- `features/organizations/`: `OrganizationsPage`, `OrganizationPage`, `OrganizationForm`, `api.ts`, `types.ts`
- `features/contacts/`: `ContactsPage`, `ContactPage`, `ContactForm`, `StatusPill`, `api.ts`, `types.ts` — includes status filter SegmentedControl
- `features/deals/`: `DealsPage`, `DealPage`, `DealForm`, `StagePill`, `LateBadge`, `api.ts`, `types.ts` — late row tint
- `App.tsx` wired with lazy-loaded routes for all pages
- Component tests: `DataTable.test.tsx` (6), `ConfirmDelete.test.tsx` (5), `ContactForm.test.tsx` (5), `DealForm.test.tsx` (5)
- 46 frontend tests total, all passing

### Dark mode ✅
- `[data-theme="dark"]` token block in `tokens.css`: page bg `#04232E`, surface `#073B4C`, ink, mist, stage tints, shadows, status/segmented variants
- `--chart-grid` / `--chart-tick` tokens in both `:root` and dark blocks; CSS cascade overrides in `global.css` for Recharts SVG elements
- `frontend/src/lib/theme.ts`: `useTheme()` hook — reads `localStorage` key `theme`, applies `data-theme` attribute via `useLayoutEffect`, returns `{ theme, toggleTheme }`
- Sun/Moon toggle button at the bottom of the sidebar in `Shell.tsx`; three hardcoded `#F0F4F5` values replaced with `var(--color-bg)`
- `frontend/src/lib/theme.test.ts`: Vitest unit tests for localStorage read/write
- `e2e/dark-mode.spec.ts`: Playwright test — toggle → reload → verify `data-theme="dark"`; toggle back → reload → verify `data-theme="light"`

## Fixes

### Code review — Dec 2026
Two bugs found during pre-merge review and fixed:

- **Timeline tie-breaking reversed** (`backend/app/deals/service.py`, `backend/app/dashboard/service.py`): sort key `(at, -id)` with `reverse=True` broke ties by id ASC instead of id DESC. Fixed to `(at, id)` with `reverse=True`.
- **`probability_overridden` set on stage change** (`backend/app/deals/service.py`): `update_deal()` could set `probability_overridden=True` when the stage changed, contradicting the spec rule that the flag is always cleared on stage change. Fixed to always use default probability and clear the flag when the stage changes.

### Code review — dark-mode branch (Dec 2026)
Two bugs found during pre-merge review and fixed:

- **Dark mode token values did not match spec §6.2** (`frontend/src/styles/tokens.css`): initial build used `#0d1117` / `#161c27` for bg/surface and `#dee6ed` for ink. Fixed to `#04232E` / `#073B4C` / `#cdd8db` per spec, with all derived muted/status/segmented variants updated.
- **Chart theming bypassed CSS tokens** (`frontend/src/features/dashboard/DashboardPage.tsx`): Recharts SVG presentation attributes cannot be overridden by CSS variables passed as React props. Fixed by adding `--chart-grid` / `--chart-tick` CSS tokens and cascade overrides in `global.css`; removed `useTheme()` / `isDark` from `DashboardPage.tsx`.

One nit addressed: `useEffect` → `useLayoutEffect` in `theme.ts` to prevent flash of light theme on initial dark-mode load.

## Next

- Phase 6: Pipeline board with dnd-kit drag-and-drop
- Phase 7: Record pages and timelines (OrganizationPage, ContactPage, DealPage with Timeline, LogActivity, StageBar)
- Phase 8: Dashboard (Greeting, KPI strip, charts, SVG funnel, follow-ups panel)
- Phase 9: End-to-end checks, `app.spec.ts`, STATUS.md update

## How to run

**One-time setup:**
```
# Install Node.js 20+
# Install uv: https://docs.astral.sh/uv/getting-started/installation/
npm install
```

**Development:**
```
npm run dev          # starts API (port 8000) + web (port 5173) together
npm run seed         # wipe and reload sample data
```

**Tests:**
```
npm test             # backend + frontend + e2e in sequence
npm run test:backend
npm run test:frontend
npm run test:e2e
```

**URL:** http://localhost:5173
