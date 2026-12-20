# Accountable MVP — Build Plan

Read `docs/spec.md` and `docs/mockups/mockup-4-chosen.html` alongside this plan.
Where this plan adds a detail the spec leaves open, this plan's wording governs.

---

## 1. Directory structure

Everything below is new. The only existing files are docs and course material.

```
accountable/
  package.json              root npm workspace + all three commands
  pyproject.toml            Python project; uv_build; module-root=backend, module-name=app
  uv.lock
  .python-version           3.12
  playwright.config.ts      e2e config; two test servers; Chrome channel
  data/
    accountable.db          created on first run; .gitignored
    e2e.db                  used only by Playwright test servers; .gitignored

  backend/
    app/
      main.py               create_app(); mounts routers; GET /api/meta; on startup creates tables
      tables.py             ALL SQLAlchemy Core tables in one place (the full data model)
      testing.py            POST /api/test/reset; mounted only when ACCOUNTABLE_TEST=1
      core/
        config.py           pydantic-settings; ACCOUNTABLE_DB, ACCOUNTABLE_NOW, ACCOUNTABLE_TEST
        clock.py            now() UTC and today() local date — the ONLY place the backend reads time
        db.py               engine; foreign keys on; one connection + transaction per request
      organizations/
        router.py
        schemas.py
        service.py
      contacts/
        router.py
        schemas.py
        service.py
      deals/
        router.py
        schemas.py
        service.py
        stages.py           pure functions: default probabilities, is_late(), expected_revenue()
      activities/
        router.py
        schemas.py
        service.py
      dashboard/
        router.py
        schemas.py
        service.py
        periods.py          pure functions: dashboard periods, follow-up date ranges
      seed/
        __main__.py         called by npm run seed; prints summary
        generate.py         generate(now) builds data in memory; load() writes it; reset() wipes+refills
        names.py            made-up company/person names, industries, activity wording
    tests/
      unit/                 no database; pure functions only
      integration/          TestClient on a real SQLite file; conftest.py provides empty + seeded apps

  frontend/
    package.json            dev, build, test scripts; frontend libraries
    index.html              title "Accountable"
    vite.config.ts          port 5173; proxy /api → 8000; @/ alias; Vitest in jsdom
    tsconfig.json
    src/
      main.tsx              loads fonts/styles; renders App
      app/
        App.tsx             routes + TanStack Query provider + Sonner
        queryClient.ts      retry settings; invalidateQueries() after every save
        Shell.tsx           84 px Midnight icon rail (mockup 4)
        NoServerBanner.tsx
      components/           shared UI: PageHeader, Panel, Dialog, Select, SegmentedControl,
                            Skeleton, EmptyState, DataTable, ConfirmDelete, Field, RecordHeader
      lib/
        api.ts              fetch wrapper; JSON in/out; 422 → field errors; "unreachable" error
        format.ts           money, axis labels, dates, percentages, plurals, website https://
        search.ts           text match against visible columns
        meta.ts             useMeta() — GET /api/meta; today comes from here, not the browser
        mutations.ts        useSave() — removes deleted record from cache, then invalidateQueries()
      styles/
        tokens.css          all CSS custom properties from spec §6; stage tints; spacing/type scale
        global.css          base reset; fonts; .num class for JetBrains Mono
      features/
        organizations/      OrganizationsPage, OrganizationPage, OrganizationForm, api.ts, types.ts
        contacts/           ContactsPage, ContactPage, ContactForm, StatusPill, api.ts, types.ts
        deals/              DealsPage, DealPage, DealForm, StageBar, StagePill, LateBadge,
                            stages.ts, api.ts, types.ts
        pipeline/           PipelinePage, PipelineSummary, Board, Column, DealCard,
                            board.ts, api.ts, types.ts
        activities/         Timeline, LogActivity, ActivityForm, api.ts, types.ts
        dashboard/          DashboardPage, Greeting, WonCharts, Funnel, FollowUps, RecentActivity,
                            api.ts, types.ts
      test/
        setup.ts            Testing Library matchers

  e2e/
    fixtures.ts             clock fix; DB reset before each test; console-error guard; drag helper
    smoke.spec.ts
    tables.spec.ts
    pipeline.spec.ts
    records.spec.ts
    dashboard.spec.ts
    app.spec.ts

  docs/
    STATUS.md               updated after every phase; includes one-time setup and run commands
    plan.md                 this file
```

Every `app/<area>/` has an empty `__init__.py`.

---

## 2. Commands

Defined in root `package.json`. No script uses inline env-var syntax (`VAR=val cmd`) — that breaks on Windows. Env vars for test servers live in `playwright.config.ts`; env vars for pytest live in `conftest.py`.

| Script | Runs |
|--------|------|
| `dev` | `concurrently --kill-others --names api,web "npm:dev:api" "npm:dev:web"` |
| `dev:api` | `uv run uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload --reload-dir backend` |
| `dev:web` | `npm run dev --workspace frontend` (Vite on 5173, opens browser) |
| `seed` | `uv run python -m app.seed` |
| `test` | Runs `test:backend`, `test:frontend`, `test:e2e` in sequence; fails if any fails |
| `test:backend` | `uv run pytest` |
| `test:frontend` | `npm run test --workspace frontend` (tsc --noEmit, then vitest run) |
| `test:e2e` | `playwright test --forbid-only` |

Playwright test servers (in `playwright.config.ts`):

| | API | Web | Database |
|--|-----|-----|----------|
| dev | 127.0.0.1:8000 | 127.0.0.1:5173 | data/accountable.db |
| e2e | 127.0.0.1:8010 | 127.0.0.1:5183 | data/e2e.db |
| pytest | inside TestClient | — | temp file per test |

The e2e API server runs with `ACCOUNTABLE_DB=data/e2e.db`, `ACCOUNTABLE_TEST=1`, and `ACCOUNTABLE_NOW=<fixed datetime>`. The e2e web server runs with `ACCOUNTABLE_WEB_PORT=5183`, `ACCOUNTABLE_API_PORT=8010`, `ACCOUNTABLE_NO_OPEN=1`. Both use strict ports.

---

## 3. Key decisions the build follows

These fill gaps the spec leaves open. Settle them once here, never again mid-build.

### 3.1 Backend

**Package layout.** `pyproject.toml` uses `uv_build` with `module-root = "backend"` and `module-name = "app"`. uv installs `backend/app/` as the importable package `app`. `uv run pytest`, `uv run uvicorn app.main:app`, and `uv run python -m app.seed` all work from the repo root.

**Database.** SQLAlchemy Core — the tech stack explicitly requires it. No ORM models. All five tables are defined in `app/tables.py` (organizations, contacts, deals, activities, stage_changes). Keeping them in one file means the data model is in one place and schema work for Supabase later touches one file. Each request gets its own connection and transaction; `max_concurrency=1` on the dependency ensures one writer at a time (SQLite has one writer). Foreign keys on via `PRAGMA foreign_keys = ON` in every connection. `CREATE TABLE IF NOT EXISTS` on startup — no migration tool needed for single-user MVP.

**Clock.** `app/core/clock.py` is the only place that reads the system time. `now()` returns UTC. `today()` returns the computer's local date. Setting `ACCOUNTABLE_NOW` to an ISO-8601 datetime starts the clock at that moment, then advances from there. The e2e servers always set it; `npm run dev` does not. The frontend takes today from `GET /api/meta`, never from `Date()`.

**SQLAlchemy Core tables.** Defined with `MetaData` and `Table`. Checks enforce stage, status, type enums; value ≥ 0; probability 0–100. Foreign keys use `ON DELETE SET NULL` for org/contact links and `ON DELETE CASCADE` for activities and stage_changes. Index every FK column and `follow_up_date`.

**Service layer.** `app/<area>/service.py` owns all business rules and queries. Routers only validate input, call service, and return output. Nothing imports a router. Routes never touch tables directly. `change_stage()` in `app/deals/service.py` is the only code that changes a deal's stage — called by PATCH deals, POST deals/move, and the stage bar.

**API field names.** Stage keys: `new`, `qualified`, `proposal`, `negotiation`, `won`, `lost`. Status keys: `lead`, `qualified`, `customer`. Activity type keys: `note`, `call`, `email`. The frontend holds the display names.

**Error shapes.** 422 → `{"errors": {"field": "message"}}`. 404 → `{"detail": "X not found"}`. 500 → JSON with 500.

**GET /api/meta.** Returns `{today, now, stages: [{key, label, probability}], quarter_start}`. The frontend uses `today` for all date comparisons.

**GET /api/pipeline.** Returns the board in one round-trip: six columns in stage order, each with its cards (position-sorted), count, value, and expected_revenue. Won and Lost carry this quarter's deals only. Board-level summary: open_value, open_count, expected_revenue, late_count. This endpoint is used only by the pipeline page.

**Timeline merge.** A deal's timeline combines DealActivity rows and StageChange rows, sorted by `occurred_at DESC, id DESC`. Each entry has `kind` (`'activity'` or `'stage_change'`), `id`, `at`. Activities add `type`, `description`, `follow_up_date`, `follow_up_done`. Stage changes add `from_stage`, `to_stage`. Ties on `occurred_at` break by `id DESC` so order is deterministic.

**Pipeline positions.** `pipeline_position` is REAL, nullable. `NULL` means auto-sort by `expected_close_date ASC` (nulls last). Once any card in a column is manually dragged, all cards in that column receive explicit float positions. Algorithm for PATCH position:
1. If the column has any NULL positions, first assign `1000, 2000, 3000, ...` to all its cards sorted by `expected_close_date ASC` (nulls last).
2. Compute `new_pos`:
   - Dropping between cards at position A (above) and B (below): `new_pos = (A + B) / 2`
   - Dropping at the top of a column (no card above): `new_pos = first_pos / 2`
   - Dropping at the bottom (no card below): `new_pos = last_pos + 1000`
3. If the gap from `new_pos` to either neighbor is `< 1e-9`, renumber the entire column to `1000 * rank` before returning.
4. Return the full updated column positions in the response so the client does not need to re-fetch.

**Dashboard sub-queries** (all in one round-trip from `GET /api/dashboard`):
1. `revenue_by_month`: `SUM(value)` for Won deals, grouped by `strftime('%Y-%m', expected_close_date)`, last 12 months. Zero months included as 0.
2. `won_by_month`: same but `COUNT(*)`.
3. `pipeline_by_stage`: open deals (not Won/Lost), `SUM(value)` and `SUM(value * probability / 100.0)` per stage.
4. `recent_activity`: UNION of contact_activities, deal_activities, and stage_changes — last 20, `ORDER BY occurred_at DESC, id DESC`.
5. `overdue_follow_ups`: activities where `follow_up_date < today` and `follow_up_done = 0`.
6. `upcoming_follow_ups`: activities where `follow_up_date BETWEEN today AND today + 14 days` and `follow_up_done = 0`.

**Follow-up boundaries.** "Today" is included in upcoming, not overdue. `overdue`: strictly `< today`. `upcoming`: `>= today AND <= today + 14`.

**Expected revenue rounding.** `(value * probability + 50) // 100` per deal. Sum the unrounded products first, round once at the end for totals. Never use Python's `round()` (it rounds halves to even). Same formula mirrored in `frontend/src/features/deals/stages.ts`.

**Delete guards.** Deleting an organization with linked contacts or deals → 409 with `{contacts: [{id, name}], deals: [{id, name}]}`. The frontend shows this in the confirmation dialog before the delete button is enabled. Deleting a contact or deal cascades their activities and stage_changes via FK or explicit service delete.

**Seed fills the database only once.** On startup, the app creates tables with `IF NOT EXISTS`, then checks if the organizations table is empty. If empty, it loads the sample data. Deleting all rows by hand does not trigger a reload. `npm run seed` / `POST /api/test/reset` explicitly wipes and reloads.

### 3.2 Frontend

**Features over kinds.** Code lives in `features/<feature>/`, one flat folder per feature: its pages, components, form, `api.ts` (TanStack Query hooks), and `types.ts`. `components/` and `lib/` hold code used by more than one feature. Neither imports from `features/` or `app/`. Imports never go in circles.

**State.** TanStack Query for all server state. Local `useState` or URL search params (`?q=`) for search/filter/sort. No global store. After every mutation, call `queryClient.invalidateQueries()` with no key — refetches everything on screen. The dataset is small so this is cheap, and no figure goes stale.

**Timeline TypeScript type.** Both deal and contact timelines use:
```ts
type TimelineEntry =
  | { kind: 'activity'; id: number; type: 'note'|'call'|'email';
      description: string; occurred_at: string;
      follow_up_date: string|null; follow_up_done: boolean }
  | { kind: 'stage_change'; id: number;
      from_stage: string; to_stage: string; occurred_at: string }
```
Throw on any unknown `kind` value so schema drift is caught immediately.

**Search in URL.** Tables keep `?q=` in the address. This lets "See all in Deals" open `/deals?q=Won`.

**No-server banner.** When the API is unreachable, the banner appears. It polls `GET /api/meta` every 5 seconds and clears itself when it answers. Vite proxy has a `proxyTimeout` of 5 seconds so a down API does not hang the browser for two minutes.

**Fonts.** Served locally via Fontsource packages, not Google Fonts CDN. This is required for offline use (`npm run dev` has no internet dependency after `npm install`).

---

## 4. Order of work

`npm test` passes at the end of every phase.

### Phase 1 — Skeleton and three commands
1. Python project: `uv init --bare`, `uv python pin 3.12`, add FastAPI, uvicorn, sqlalchemy, pydantic-settings; dev group: pytest, httpx. Set `uv_build` with `module-root = "backend"` and `module-name = "app"` in `pyproject.toml`.
2. `app/main.py`, `app/core/config.py`, `app/core/clock.py`. `GET /api/meta` returns today, now, six stages with probabilities, and quarter_start.
3. `npm create vite@latest frontend -- --template react-ts`; remove demo files; install libraries; `vite.config.ts` with `/api` proxy and `@/` alias; `tsconfig.json` with same alias.
4. Root `package.json`: workspace, all six scripts, `concurrently`, `@playwright/test`.
5. `playwright.config.ts`: Chrome channel, 1 worker, 1440×900, two test-server pairs as above, `reuseExistingServer: false`.
6. One test of each kind: pytest `/api/meta` lists six stages; Vitest app renders shell; Playwright `smoke.spec.ts` loads "Accountable".

**Done when:** `npm test` passes; `uv run pytest` works from repo root; `npm run dev` starts both servers; `/api/meta` answers through Vite proxy; Ctrl+C stops both.

### Phase 2 — Database, tables, and business areas
1. `app/tables.py`: all five SQLAlchemy Core tables. `app/core/db.py`: engine, FK pragma, one connection per request with `max_concurrency=1`.
2. Pure functions first with unit tests: `app/deals/stages.py` (probabilities, is_late, expected_revenue) and `app/dashboard/periods.py` (follow-up ranges).
3. Each area in turn — organizations, contacts, deals, activities, dashboard — with router, schemas, and service. Test file alongside each. Happy path CRUD, 404s, 422s, constraint tests.
4. Stage-change rules: `change_stage()` is the single entry point; updates probability (unless `probability_overridden`); inserts StageChange row; clears `probability_overridden`.
5. Pipeline position: PATCH position with float midpoint algorithm, NULL→auto-sort, renumber on gap < 1e-9, return new positions.
6. `GET /api/pipeline` endpoint with per-column cards, totals, board summary.
7. `GET /api/dashboard` with all six sub-queries in one handler.
8. Delete guards: 409 for org-with-links; cascade for contacts and deals.
9. `app/testing.py`: `POST /api/test/reset`; only mounted when `ACCOUNTABLE_TEST=1`; integration test confirms it is absent otherwise.

**Done when:** all backend unit and integration tests pass.

### Phase 3 — Sample data
1. `app/seed/generate.py`: `generate(now, seed=42)` builds everything in memory; `load()` inserts in one transaction; `reset()` wipes and calls both.
2. Recipe: 10–12 orgs, 25–30 contacts (mix of Lead/Qualified/Customer), 30–35 deals (all 6 stages; 8–10 Won in past 12 months; 3–4 Lost; 4–5 late; close dates spread across next 6 months), 40–50 contact activities, 40–50 deal activities, implied stage changes. Follow-ups: 3–4 overdue, 4–5 upcoming (within 14 days), several already done.
3. `app/seed/__main__.py`: calls `reset()` and prints a summary line.
4. Unit test `test_seed.py` runs `generate()` on a list of awkward dates (year boundary, quarter boundary, Sunday, Monday, leap day) and asserts: counts in range; every stage and status present; at least one Won per month in past 12 months; all won deals' main contacts are customers; stage history runs New→current in date order; overdue and upcoming follow-ups present.

**Done when:** `test_seed.py` passes for all dates; `GET /api/dashboard` returns seed data live.

### Phase 4 — Frontend shell
1. Fontsource packages: Instrument Sans (400/500/600/700), Instrument Serif 400, JetBrains Mono (400/500/600). `tokens.css` and `global.css`.
2. `app/Shell.tsx`: 84 px Midnight icon rail, five icons, active state with Sea Green left bar. `app/App.tsx`: routes with empty page stubs. `app/queryClient.ts`. `app/NoServerBanner.tsx`.
3. `lib/api.ts`, `lib/format.ts`, `lib/search.ts`, `lib/meta.ts`, `lib/mutations.ts`. Shared components: PageHeader, Panel, Dialog (closes on Escape), Select, SegmentedControl, Skeleton, EmptyState.
4. `features/deals/stages.ts` (mirror of backend stage logic, same rounding). StagePill, LateBadge, StatusPill.
5. Vitest tests: `format.test.ts`, `api.test.ts`, `stages.test.ts`.

**Done when:** lib tests pass; stopping the API shows the banner; screenshot of rail matches mockup 4.

### Phase 5 — Tables and forms
1. `components/DataTable` on TanStack Table: search (client-side via `lib/search.ts`), sort, count chip, sticky heading, row click, edit/delete icon buttons, skeleton rows, empty state.
2. OrganizationsPage, ContactsPage, DealsPage in their feature folders with `api.ts` and `types.ts`. Late-deal Raspberry row tint in DealsPage.
3. ContactList status filter: SegmentedControl with per-status counts.
4. OrganizationForm, ContactForm, DealForm in Dialogs with React Hook Form + Zod schema in same file. `DealForm`: org is required (even after org deleted); contact picker groups org's contacts first; changing stage fills probability (and today for Won/Lost); Won/Lost probability is locked.
5. `components/ConfirmDelete`: org 409 dialog names linked records and disables Delete while links remain; contact/deal cascade dialog.
6. Component tests: DataTable (search+count, sort, row click), ConfirmDelete wording, ContactForm (email, Lead default), DealForm (stage→probability, Won/Lost date, contact picker order).

**Done when:** component tests pass; `tables.spec.ts` passes.

### Phase 6 — Pipeline
1. Pipeline board via `@dnd-kit/core` + `@dnd-kit/sortable`. `DndContext` with PointerSensor (5 px threshold) + KeyboardSensor. SortableContext per column. DragOverlay for lifted card.
2. Columns: header with count, value, expected revenue; "+" button; Won/Lost columns show "This quarter" and "See all in Deals". Per-column scroll.
3. `DealCard`: name, value, close date, contact, probability, late badge (Raspberry border), "set by hand" pencil icon.
4. `features/pipeline/board.ts`: pure functions — `applyMove({stage, index})` returns next board state; compute column totals; map drop position to index even when search hides cards; rollback on failure.
5. Cross-column drop: PATCH stage (optimistic update of board state in `onMutate`; revert + toast on error). Within-column drop: PATCH position (same optimistic pattern).
6. "+" opens DealForm pre-filled with that stage; new card appears at top.
7. `board.test.ts`: move within column; move cross-column; totals after move; index with hidden cards; rollback.

**Done when:** `board.test.ts` passes; `pipeline.spec.ts` passes including keyboard move and rollback.

### Phase 7 — Record pages and timelines
1. OrganizationPage, ContactPage, DealPage with skeletons. StageBar in DealPage (six steps; "Mark won" / "Mark lost" beside it).
2. `features/activities/Timeline`: renders both entry kinds from the `TimelineEntry` union. Stage changes show "Moved from X to Y" in a distinct style. Follow-up checkbox (optimistic tick, revert on error). Edit/delete menu on activities.
3. `features/activities/LogActivity` and `ActivityForm`. Delete activity confirmation dialog.

**Done when:** `records.spec.ts` passes.

### Phase 8 — Dashboard
1. Two-column layout (CSS grid `minmax(0,1fr) 400px`). Greeting from `lib/meta.ts` (morning/afternoon/evening in Instrument Serif).
2. KPI strip: 4 stat tiles (open pipeline value, expected revenue, won this month count, won this month revenue) with month-on-month trend arrows.
3. Recharts line chart (revenue won, last 12 months) + bar chart (deals won count). Zero months shown; buckets after today empty.
4. SVG funnel: fixed visual taper, four open stages (New→Negotiation), colour-coded bands, deal count + value + expected revenue as labels. Renders empty bands gracefully when value is 0.
5. Follow-ups panel (SegmentedControl for range; Overdue in Raspberry; Upcoming; "Mark done" button). Recent activity feed (last 20, type icon, link, timestamp).

**Done when:** `dashboard.spec.ts` passes; screenshot close to mockup 4.

### Phase 9 — End-to-end checks and handover
1. Write `app.spec.ts`: every screen loads with sample data, no console error, screenshots at 1440×900 and 1280×800, no horizontal scroll at 1280, loads within 1 second after warm-up, no requests leave 127.0.0.1, Escape closes dialogs.
2. Manual pass in Chrome at today's real date: every section and every action from the intent's success criteria, console open.
3. Update `docs/STATUS.md`: one-time setup (install Node, install uv, `npm install`), then `npm run dev`, `npm run seed`, `npm test`. URL http://localhost:5173.

**Done when:** `npm test` passes in a fresh clone after `npm install`; `docs/STATUS.md` is current.

---

## 5. What could break

These are the bugs most likely to surface mid-build — not vague risks but specific failure modes.

1. **Pipeline position float loss.** After many drags between the same two cards, the gap falls below 1e-9 and positions become indistinguishable. The renumber must be done atomically in the PATCH handler (in the same transaction), and the new positions must be returned to the client so the client does not compute stale values. If the response omits them the board will mis-sort on the next render.

2. **NULL-to-explicit transition in a column.** When the first drag happens in a column, all cards must receive positions at that moment before the new position is computed. If the backend skips this step, some cards will have NULL and others floats, and the sort is undefined.

3. **Timeline ties.** An activity and a stage-change row can share the same `occurred_at` if they are created in the same request. Break ties with `id DESC` on both backend and frontend. Without this the order flips between loads.

4. **Dashboard month boundary.** `expected_close_date` is stored as a DATE string. `strftime('%Y-%m', expected_close_date)` groups by calendar month in UTC. If a deal's close date is `2025-12-31` and the user is in UTC+13, the browser's local month is January 2026 but the backend groups it as December 2025. The fix is to treat dates as local calendar dates throughout (DATE, not DATETIME) and never convert them. Already true if `expected_close_date` is stored as `YYYY-MM-DD` and the query uses `strftime` without a timezone offset.

5. **Follow-up boundary edge case.** A follow-up due today must appear in upcoming, not overdue. The query must use `follow_up_date >= date('now', 'localtime')` for upcoming and `follow_up_date < date('now', 'localtime')` for overdue. Using UTC `'now'` without `'localtime'` will misclassify follow-ups near midnight for non-UTC users.

6. **Vite proxy hang.** When the API server is not running, the default Vite proxy waits the full TCP timeout (~2 min) before giving up. Set `proxyTimeout: 5000` and `timeout: 5000` on the proxy config so the no-server banner appears promptly.

7. **Delete org race.** The confirmation dialog fetches linked records counts from `GET /organizations/{id}` before showing the Delete button. If a user opens two tabs, counts can be stale. This is minor for a single-user MVP; just ensure the frontend always fetches fresh before displaying the dialog.

8. **probability_overridden flag.** A PUT to update the deal's name must not clear `probability_overridden`. Only a stage change clears it. Any code path that calls `UPDATE deals SET ...` must explicitly not touch `probability_overridden` unless it is a stage change.

9. **SVG funnel crash on zero data.** If there are no open deals, all pipeline-by-stage values are 0. The funnel must render bands of 0 height rather than divide by 0 or return NaN width values.

10. **Seed idempotency.** `npm run seed` and `POST /api/test/reset` must delete all rows before inserting. If they only insert, running seed twice doubles the data. Use `DELETE FROM <table>` in reverse FK order (activities, stage_changes, deals, contacts, organizations) inside a transaction.

11. **Windows command compatibility.** No npm script may use `VAR=val cmd` syntax — that is Bash-only. All environment variables for test servers live in `playwright.config.ts`; for pytest they live in `conftest.py`.

12. **Rounding divergence.** The backend and frontend must use the same half-up rounding formula. Use `(value * probability + 50) // 100` per deal. Sum unrounded products, round once at the end for totals. If the frontend uses `Math.round()` and the backend uses Python's `round()` they will diverge on halves.

---

## 6. Decisions — what was considered and rejected

| Considered | Rejected because | What is used instead |
|---|---|---|
| Raw sqlite3 | TECH_STACK.md explicitly requires SQLAlchemy Core | SQLAlchemy Core tables in `tables.py` |
| SQLAlchemy ORM (declarative models) | TECH_STACK.md says Core; ORM adds a layer the MVP doesn't need | SQLAlchemy Core with `Table` and `MetaData` |
| Alembic migrations | Single-user MVP; SQLite is replaced by Supabase later; `CREATE TABLE IF NOT EXISTS` is enough | Schema created on startup; `npm run seed` wipes and reloads |
| Lexorank library | Spec §Concern 1 explicitly says use float + renumber | Custom float midpoint with 1e-9 gap check |
| Separate Lead model | Spec says "A lead is a contact with the lead status" | `status = 'lead'` on Contact |
| Redux / Zustand | Spec says "No global state store needed for MVP" | TanStack Query + local state |
| Server-side pagination | Seed data is at most ~200 rows; client-side is fast enough | Client-side filter/sort via `lib/search.ts` and TanStack Table |
| Code grouped by kind (all routers together, all services together) | Adding a new area (e.g., Invoices for future ERP) requires editing several shared files | One folder per business area with router/schemas/service |
| `index.ts` barrel re-exports | Adds indirection with no benefit at this scale | Direct imports using the `@/` alias |
| Mock Service Worker for frontend tests | Adds setup complexity; component tests do not need the network | React Testing Library renders components with stubbed props; hooks tested separately |
| Recharts FunnelChart | Draws trapezoids matching the rejected Mockup 3; Mockup 4 uses a centred-bar funnel | Custom SVG bands in `features/dashboard/Funnel.tsx` |
| Generated TypeScript API client | Worth adding when the API grows or Supabase arrives; overkill now | Hand-written types in `features/<area>/types.ts` |
| Inline env vars in npm scripts (`VAR=val cmd`) | Breaks on Windows | Separate `dev:api` / `dev:web` scripts; test server env vars in `playwright.config.ts` |
| Optimistic updates for all mutations | Adds complexity; latency is not noticeable on table saves | Optimistic updates only on Pipeline drag/drop (`onMutate` in dnd-kit handlers) |
| Pixel-by-pixel screenshot comparison | Breaks on minor font rendering differences | Screenshots compared by eye after each UI phase and at Test |

---

## 7. Proof

### Backend (pytest)

**Unit tests** (`backend/tests/unit/`) — no database:

| File | Checks |
|---|---|
| `test_stages.py` | Default probabilities for all 6 stages; is_late (open + past close date; never late when no close date or when Won/Lost); days_late; probability_overridden flag behaviour; expected_revenue rounding (half-up, once at end of totals) |
| `test_periods.py` | Follow-up ranges on ordinary day, Sunday, Monday, first day of quarter, Jan 1, Dec 31; "today" in upcoming not overdue |
| `test_seed.py` | Runs `generate()` on 8 awkward dates; asserts counts, all stages/statuses present, Won per month, customers, stage history order, follow-up mix |

**Integration tests** (`backend/tests/integration/`) — TestClient on real SQLite:

| File | Checks |
|---|---|
| `test_app.py` | `/api/meta`; 404 and 422 shapes; data survives restart; new DB fills on startup; `npm run seed` wipes and refills; test-reset absent without ACCOUNTABLE_TEST |
| `test_organizations.py` | CRUD; 409 on delete with links (response includes counts); linked records kept with no org after delete |
| `test_contacts.py` | CRUD; email validation; new contact starts as Lead; status filter; cascade delete of activities |
| `test_deals.py` | CRUD; stage change does all four things; probability_overridden survives PUT, cleared on stage change; float position: NULL→auto, manual persists, renumber on gap < 1e-9, response returns new positions; 409 and cascade delete |
| `test_pipeline.py` | Six columns in order; cards position-sorted; Won/Lost this quarter only; board totals exclude Won/Lost |
| `test_activities.py` | CRUD; done requires follow_up_date; timeline merge sort (newest first, tie broken by id); stage-change entries appear |
| `test_dashboard.py` | Known fixture with pre-computed answers; all six sub-queries correct; follow-up boundaries; marking deal Won updates figures |
| `test_speed.py` | Every GET answers in < 200 ms on seed data |

### Frontend (Vitest, beside the code)

| File | Checks |
|---|---|
| `lib/format.test.ts` | Money formatting; axis labels ($150k, $1.2M); dates; 24-hour time; percentages; "1 deal" / "2 deals"; website https:// prefix |
| `lib/search.test.ts` | Case-insensitive; matches any visible column; money and dates as displayed |
| `lib/api.test.ts` | 422 → field errors; unreachable error on 503 with header or failed fetch |
| `features/deals/stages.test.ts` | Expected revenue rounding matches backend test cases |
| `features/pipeline/board.test.ts` | Move within column; cross-column move; totals after move; index with hidden cards; rollback |
| `components/DataTable.test.tsx` | Search + count chip; sort (asc/desc); row click opens record; action buttons stop propagation |
| `components/ConfirmDelete.test.tsx` | Wording per record type; singular/plural; "This can't be undone." |
| `features/contacts/ContactForm.test.tsx` | Name required; email shape; new contact defaults to Lead |
| `features/deals/DealForm.test.tsx` | Required fields; stage→probability fill; Won/Lost→today; probability locked at Won/Lost; contact picker groups org's contacts first; org required |
| `features/dashboard/Greeting.test.tsx` | Morning/afternoon/evening at boundaries |

### End-to-end (Playwright, `e2e/`)

Every test runs with the clock fixed and a fresh seeded database. Any console error fails the test.

| File | Covers |
|---|---|
| `smoke.spec.ts` | Dashboard loads |
| `tables.spec.ts` | Add/search/sort/edit/delete for each entity; persist after refresh; contact status filter; delete org blocked then allowed; org's contacts and deals kept after delete; "See all in Deals" search |
| `pipeline.spec.ts` | Drag to new column (column totals change; Deals shows new stage + probability); drag within column (order persists after refresh); keyboard move; probability set by hand (survives intra-column move; resets on stage change); drag to Won (message, close date, contact becomes customer); "+" adds card at top; late cards; search shows "Showing N of M"; failed save rolls card back with message |
| `records.spec.ts` | Org page tabs; website link; deal timeline empty state; log activity with follow-up (appears in timeline + dashboard); mark done then untick; stage bar moves deal (stage-change entry in timeline + recent activity); edit/delete activity; changing main contact moves history |
| `dashboard.spec.ts` | KPI tiles match `/api/deals` for each period; charts have correct bucket count; open figures match open deals; follow-up range picker; "Today" label; marking deal Won updates dashboard; log follow-up for this week appears |
| `app.spec.ts` | Every screen: sample data visible; screenshot at 1440×900 and 1280×800; no horizontal scroll at 1280; loads within 1 second (after warm-up); no requests outside 127.0.0.1; Escape closes dialogs; keyboard reaches Save; no-server banner shows spec wording |

### Success-criteria map

| Criterion | Proved by |
|---|---|
| 1. Start with one command; sample data on every screen | `smoke.spec.ts`, `app.spec.ts`, Phase 1 manual check, `docs/STATUS.md` |
| 2. Add/search/sort/edit/delete; persists; reset works | Table integration tests; DataTable/ConfirmDelete/form tests; `tables.spec.ts`; `test_app.py` (restart + reset) |
| 3. Contact status filter; detail pages show linked records | `test_contacts.py`; `tables.spec.ts`; `records.spec.ts` |
| 4. Pipeline drag; stage + probability updated; position persists; totals change; late deals stand out | `test_deals.py`, `test_pipeline.py`, `board.test.ts`, `pipeline.spec.ts` |
| 5. Activity timeline; stage-change entries; follow-ups on dashboard | `test_activities.py`; `records.spec.ts` |
| 6. Dashboard figures correct; reflect deal won / new follow-up | `test_dashboard.py`; `dashboard.spec.ts` |
| 7. Sharp, modern, brand-correct; dashboard visually stunning | Screenshots compared with mockup 4 after each UI phase and at Test |
| 8. Used end-to-end in a real browser; no console errors | Console guard in every e2e test; agent's pass in Phase 9; user's own pass and sign-off |
