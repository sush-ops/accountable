# Accountable — Product Specification

## Product

### Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

### What it is

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. The current version is a complete sales CRM for one person, running on their own computer — a private Salesforce that does the everyday CRM essentials really well, sharp, modern, professional, and a pleasure to use.

**Five sections:** Dashboard, Organizations, Contacts, Deals, Pipeline. See §5 for detailed behaviour.

**Four record types:** Organization, Contact, Deal, Activity (Contact or Deal variant). See §2 for the data model.

### Users and scope

One salesperson, using Accountable on their own computer every day. No other systems are involved.

### Constraints

- Runs locally with one documented command that works on Mac, Linux and Windows; no internet connection needed to use it.
- Every change persists after a browser refresh and after a restart.
- One documented command resets the data to the sample data.
- Designed for a laptop or desktop screen. US dollars only. Supports light and dark mode; light is the default; the user's choice is persisted in `localStorage` and survives a page reload.
- Not in scope: sign-in, user accounts, multi-user, mobile layout, AI features, email/calendar/phone integrations, non-USD currencies, reports beyond the dashboard, tags, custom fields, editable pipeline stages, import/export.

### Success criteria

1. Someone non-technical can start Accountable with the one documented command, open it in a browser and land on the dashboard, with sample data on every screen.
2. Organizations, contacts and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change persists after a refresh and after a restart. Deleting asks first. The reset command brings back the sample data.
3. Contacts can be filtered by status, and each record's page shows the records it's linked to.
4. Dragging a deal to another column on the pipeline changes its stage and its probability of close, and the deals list reflects both. A card dropped anywhere in a column stays there after a refresh. The board's and columns' totals and expected revenue change as soon as the card moves. A deal added in a column starts at that stage, and late deals stand out.
5. An activity or follow-up logged on a contact or deal appears in its timeline, newest first, and so does an entry for each change of stage. Follow-ups show on the dashboard as upcoming or overdue until they're marked done.
6. The dashboard's figures match the data and reflect a deal marked won or a new follow-up.
7. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
8. Before it's called done, someone has used it end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, with no errors in the browser's console.

---

## Concerns

1. **Pipeline position persistence is non-trivial.** The intent requires that a card dropped anywhere in a column "stays where it was dropped" after a refresh. This needs an explicit sort-order field on the deal. We use a nullable float `pipeline_position`: null means "auto-sort by close date"; once any card in a column is manually dragged, all cards in that column receive explicit positions. New cards added to a column that already has explicit positions are placed last. The backend must handle concurrent position updates atomically.

2. **Stage-change auto-probability vs. manual override.** A deal takes its new stage's default probability when it moves, but a manually set probability must be preserved until the next stage change. We track this with a boolean `probability_overridden` flag on the deal, cleared whenever the stage changes.

3. **Timeline mixes two sources.** A deal's timeline combines user-created DealActivity rows and system-generated StageChange rows. The API must merge and sort them by timestamp. Clients must render both types from one list.

4. **Dashboard query complexity.** The dashboard aggregates across four tables. The `/api/dashboard` endpoint must compute: monthly revenue (last 12 months), deals-won count per month, open pipeline by stage, recent activity across both activity types, and follow-ups. This is six separate queries; they should run in one round-trip.

5. **Deleting an organization with linked records.** The confirmation dialog must name the linked contacts and deals. The DELETE endpoint must refuse if any remain; the frontend must fetch and display them in the dialog before the user confirms.

6. **Fractional indexing edge cases.** Float positions can lose precision after many insertions between adjacent items. If the gap between two adjacent positions falls below 1e-9, the backend should renumber the whole column (integer steps of 1000) before returning. This keeps the UI fast and correct without a Lexorank library.

---

## 1. Overview

Accountable is a single-user sales CRM running locally. The backend exposes a JSON REST API (FastAPI/Python); the frontend is a React SPA (Vite/TypeScript). Data lives in SQLite. The app starts with one command (`npm run dev`) and ships with realistic sample data.

**Five sections:** Dashboard, Organizations, Contacts, Deals, Pipeline.

**Four record types:** Organization, Contact, Deal, Activity (Contact or Deal variant).

---

## 2. Data Model

### 2.1 Organizations

| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | auto-increment |
| name | TEXT NOT NULL | |
| website | TEXT | |
| industry | TEXT | |
| notes | TEXT | |
| created_at | DATETIME | UTC, default now |
| updated_at | DATETIME | UTC, updated on write |

### 2.2 Contacts

| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| name | TEXT NOT NULL | |
| email | TEXT | |
| phone | TEXT | |
| job_title | TEXT | |
| organization_id | INTEGER FK → organizations | nullable |
| status | TEXT NOT NULL | 'lead' \| 'qualified' \| 'customer' |
| created_at | DATETIME | |
| updated_at | DATETIME | |

### 2.3 Deals

| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| name | TEXT NOT NULL | |
| organization_id | INTEGER FK → organizations | nullable |
| contact_id | INTEGER FK → contacts | nullable (main contact) |
| stage | TEXT NOT NULL | 'New' \| 'Qualified' \| 'Proposal' \| 'Negotiation' \| 'Won' \| 'Lost' |
| value | REAL NOT NULL | USD |
| probability | INTEGER NOT NULL | 0–100 |
| probability_overridden | BOOLEAN NOT NULL | false by default; true when user sets probability manually; cleared on stage change |
| expected_close_date | DATE | |
| pipeline_position | REAL | NULL = auto-sort by close date; set once any card in the column is manually dragged |
| created_at | DATETIME | |
| updated_at | DATETIME | |

**Default probabilities by stage:** New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.

A deal is **late** when `stage NOT IN ('Won','Lost')` and `expected_close_date < today`.

### 2.4 Contact Activities

| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| contact_id | INTEGER FK → contacts NOT NULL | |
| type | TEXT NOT NULL | 'note' \| 'call' \| 'email' |
| description | TEXT | |
| occurred_at | DATETIME NOT NULL | |
| follow_up_date | DATE | nullable |
| follow_up_done | BOOLEAN NOT NULL | false by default |
| created_at | DATETIME | |
| updated_at | DATETIME | |

### 2.5 Deal Activities

| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| deal_id | INTEGER FK → deals NOT NULL | |
| type | TEXT NOT NULL | 'note' \| 'call' \| 'email' |
| description | TEXT | |
| occurred_at | DATETIME NOT NULL | |
| follow_up_date | DATE | nullable |
| follow_up_done | BOOLEAN NOT NULL | false by default |
| created_at | DATETIME | |
| updated_at | DATETIME | |

### 2.6 Stage Changes (system-generated)

| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| deal_id | INTEGER FK → deals NOT NULL | |
| from_stage | TEXT NOT NULL | |
| to_stage | TEXT NOT NULL | |
| changed_at | DATETIME NOT NULL | UTC, set on write |

---

## 3. API Specification

Base path: `/api`. All responses are JSON. Errors return `{"detail": "..."}`.

### 3.1 Organizations

| Method | Path | Description |
|--------|------|-------------|
| GET | `/organizations` | List all; supports `?search=` (name) and `?sort=name\|industry\|created_at` + `?order=asc\|desc` |
| POST | `/organizations` | Create |
| GET | `/organizations/{id}` | Detail with linked contacts and deals |
| PUT | `/organizations/{id}` | Update |
| DELETE | `/organizations/{id}` | Fails with 409 if linked contacts or deals exist; response includes lists of both |

### 3.2 Contacts

| Method | Path | Description |
|--------|------|-------------|
| GET | `/contacts` | List all; supports `?search=` (name, email), `?status=lead\|qualified\|customer`, `?sort=`, `?order=` |
| POST | `/contacts` | Create |
| GET | `/contacts/{id}` | Detail with organization and activity timeline |
| PUT | `/contacts/{id}` | Update |
| DELETE | `/contacts/{id}` | Cascades: deletes all contact activities for this contact |

### 3.3 Deals

| Method | Path | Description |
|--------|------|-------------|
| GET | `/deals` | List all; supports `?search=`, `?sort=`, `?order=` |
| POST | `/deals` | Create; set stage default probability unless overridden in body |
| GET | `/deals/{id}` | Detail with organization, contact, and merged timeline (activities + stage changes) |
| PUT | `/deals/{id}` | Full update; if stage changed, update probability (unless `probability_overridden`) and insert a StageChange row |
| DELETE | `/deals/{id}` | Cascades: deletes deal activities and stage changes |
| PATCH | `/deals/{id}/stage` | `{stage}` — changes stage, inserts StageChange, sets default probability |
| PATCH | `/deals/{id}/position` | `{stage, position, column_positions}` — updates pipeline_position for this deal and optionally re-indexes the column if needed |

### 3.4 Activities (Contact)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/contacts/{id}/activities` | Log a contact activity |
| PUT | `/contact-activities/{id}` | Edit |
| DELETE | `/contact-activities/{id}` | Delete |

### 3.5 Activities (Deal)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/deals/{id}/activities` | Log a deal activity |
| PUT | `/deal-activities/{id}` | Edit |
| DELETE | `/deal-activities/{id}` | Delete |

### 3.6 Dashboard

| Method | Path | Description |
|--------|------|-------------|
| GET | `/dashboard` | Returns all dashboard data in one response (see shape below) |

**Dashboard response shape:**

```json
{
  "revenue_by_month": [{"month": "2025-01", "revenue": 0}],
  "won_by_month": [{"month": "2025-01", "count": 0}],
  "pipeline_by_stage": [{"stage": "New", "value": 0, "expected_revenue": 0}],
  "recent_activity": [
    {
      "id": 1,
      "source": "contact_activity | deal_activity | stage_change",
      "summary": "...",
      "occurred_at": "..."
    }
  ],
  "follow_ups": {
    "overdue": [...],
    "upcoming": [...]
  }
}
```

- `revenue_by_month`: won deals, last 12 months, grouped by close date month.
- `won_by_month`: count of won deals per month, last 12 months.
- `pipeline_by_stage`: open deals only (not Won/Lost), `expected_revenue = value × probability / 100`.
- `recent_activity`: last 20 entries across contact activities, deal activities, and stage changes, sorted newest first.
- `follow_ups.overdue`: activities with `follow_up_date < today` and `follow_up_done = false`.
- `follow_ups.upcoming`: activities with `follow_up_date` between today and today+14 days, `follow_up_done = false`.

---

## 4. Frontend Architecture

### 4.1 Routing (React Router v6)

| Path | Component |
|------|-----------|
| `/` | Dashboard |
| `/organizations` | OrganizationList |
| `/organizations/:id` | OrganizationDetail |
| `/contacts` | ContactList |
| `/contacts/:id` | ContactDetail |
| `/deals` | DealList |
| `/deals/:id` | DealDetail |
| `/pipeline` | Pipeline |

### 4.2 State & Data Fetching

Use **TanStack Query** (React Query) for server state. Keep UI state (search text, sort column, filters) in component-local state or URL search params. No global state store needed for MVP.

Mutations invalidate the relevant query keys immediately on success. Optimistic updates are optional.

### 4.3 Key Libraries

| Purpose | Library |
|---------|---------|
| Data tables | TanStack Table v8 |
| Charts | Recharts |
| Drag-and-drop | @dnd-kit/core + @dnd-kit/sortable |
| Routing | React Router DOM v6 |
| HTTP client | Axios |
| Form handling | React Hook Form |
| Date handling | date-fns |
| Icons | Lucide React |

---

## 5. UI Sections — Detailed Behaviour

### 5.1 Dashboard

**Design direction:** Mockup 3 (minimal). 200 px sidebar with labelled nav sections; compact KPI strip with month-on-month trend indicators (↑/↓); four rows on the dashboard. See `docs/mockups/mockup-4-chosen.html` for the refined version.

**Layout:** full-width, four rows.

- **Row 1 — KPI strip:** Total open pipeline value, total expected revenue (sum of value × probability for open deals), deals won this month (count), revenue won this month. Each as a stat tile with a month-on-month trend indicator (up/down arrow + delta vs prior month).
- **Row 2 — Charts (side by side):**
  - *Revenue won by month* — line chart, last 12 months, x = month label, y = USD revenue. Zero months shown as 0, not omitted.
  - *Deals won by month* — bar chart, last 12 months, x = month label, y = count.
- **Row 3 — Pipeline funnel (full width):**
  - A top-down trapezoid funnel, narrowing from New at the top to Negotiation at the bottom. Each stage is one colour-coded trapezoidal band. The funnel uses a fixed visual taper (not proportional to value) so it always reads as a funnel shape; deal count, total value and expected revenue appear as labels inside or beside each band. Stage colours follow §6.2. Won and Lost are not shown (open pipeline only).
- **Row 4 — Activity + Follow-ups (side by side):**
  - *Recent activity* — scrollable feed, last 20 entries, timestamp + summary.
  - *Follow-ups* — two sub-sections: Overdue (highlighted in Raspberry) and Upcoming (next 14 days). Each item shows the linked record name, description, due date, and a "Mark done" button.

### 5.2 Organizations

**List view:** sortable columns (Name, Industry, Website, Created), search, Add button, Edit/Delete per row.

**Delete dialog:** "Delete [name]? This cannot be undone." If linked contacts or deals exist: "This organization has [n] contacts and [n] deals. Reassign or delete those first." Delete button disabled until links are cleared.

**Detail view:** Name, website, industry, notes — editable inline or via modal. Two tabs: Contacts (table) and Deals (table).

### 5.3 Contacts

**List view:** sortable columns (Name, Status, Job Title, Organization, Email), search, status filter chips (All / Lead / Qualified / Customer), Add, Edit/Delete per row.

**Detail view:** all fields, linked organization (clickable), and an activity timeline (newest first). Timeline shows ContactActivity entries only. Log Activity button opens a modal (type, description, occurred at, optional follow-up date).

### 5.4 Deals

**List view:** sortable columns (Name, Stage, Value, Probability, Close Date, Organization, Contact). Late deals (open + past close date) shown with a Raspberry background tint on that row or a warning icon. Search, Add, Edit/Delete per row.

**Detail view:** all fields, linked org and contact (clickable). Merged timeline (newest first): DealActivity entries and StageChange entries (displayed as "Moved from X to Y" in a distinct style). Log Activity button (same modal as contacts but linked to this deal).

### 5.5 Pipeline

**Board:** six columns, one per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost.

**Column header:** stage name, total value of open deals in that column, expected revenue.

**Board header:** total open pipeline value, total expected revenue across all non-Lost/Won columns (or designer's call on what to show at board level — won/lost totals could be shown dimmed).

**Card:** deal name, value, close date, main contact, probability. Late deals show a Raspberry border or badge.

**Drag behaviour (implemented with @dnd-kit):**
- Drop to another column: update stage + set default probability (clear `probability_overridden`), insert StageChange, update `pipeline_position` to place card at drop target's position in the new column.
- Drop within same column: update `pipeline_position` only.
- Totals recalculate in the UI immediately on drop (optimistic).

**Add deal from column:** a "+ Add deal" button at the bottom of each column opens the new-deal modal with that stage pre-filled.

**Default sort within column:** cards with `pipeline_position = NULL` sort by `expected_close_date ASC`. Once any card is manually dragged in a column, the backend assigns positions to all cards in that column (computed from their current order at the moment of the drag).

### 5.6 Tables — Universal Behaviour

Every table (Organizations, Contacts, Deals):
- Search box filters rows client-side (or server-side for large data) by relevant text fields.
- Click a column heading to sort ascending; click again for descending; a third click clears the sort.
- "+ Add" button opens a creation modal.
- Edit (pencil icon) opens an edit modal pre-filled with the row's data.
- Delete (trash icon) opens a confirmation dialog.
- Row is clickable to open the detail page (except Edit/Delete buttons which stop propagation).

---

## 6. Design System

Accountable uses its own brand defined in `docs/BRAND.md`.

### 6.1 Typography

| Use | Font | Weight |
|-----|------|--------|
| Page titles, section headings | Instrument Sans | Bold (700) |
| Table headings, labels | Instrument Sans | SemiBold (600) |
| Body copy, cell text | Instrument Sans | Regular (400) |
| Taglines, callout numbers | Instrument Serif | Italic |
| Monetary values, IDs, dates | JetBrains Mono | Regular (400) |

Load all three from Google Fonts.

### 6.2 Colour Palette

| Token | Hex | Use |
|-------|-----|-----|
| `--color-primary` | `#06D6A0` Sea Green | Primary buttons, active states, success, pipeline stage 1–3 |
| `--color-secondary` | `#FFC145` Marigold | Secondary accents, pipeline stage 4 |
| `--color-tertiary` | `#F78C6B` Coral | Tertiary accents, pipeline stage 5–6, charts series 3 |
| `--color-info` | `#118AB2` Cerulean | Informational banners, links |
| `--color-alert` | `#EF476F` Raspberry | Overdue items, destructive actions, late deal indicators |
| `--color-ink` | `#073B4C` Midnight | All body text on light backgrounds |
| `--color-mist` | `#CDD8DB` Sea Mist | Text on dark backgrounds |
| `--color-bg` | `#F0F4F5` | Page background (light mode) |
| `--color-surface` | `#FFFFFF` | Panels, cards, modals |

Sea Green and Marigold are too bright for small body copy on light backgrounds — darken them (`#04A07A` and `#B8860B`) when used as text colour directly. On dark backgrounds, lighten them slightly instead (`#2FFFC0` and `#FFD580`) when used as text.

#### Dark mode token overrides

When the `data-theme="dark"` attribute is set on `<html>`, the following tokens are overridden:

| Token | Dark value | Notes |
|-------|------------|-------|
| `--color-bg` | `#04232E` | Page background |
| `--color-surface` | `#073B4C` | Panels, cards, modals (Midnight) |
| `--color-ink` | `#CDD8DB` | Body text (Sea Mist) |

All other tokens (brand colours, alert, info, status, stage) stay the same in both modes. Chart elements (axis labels, grid lines, tooltip backgrounds) must reference these tokens explicitly rather than hard-coding hex values.

**Chart series colours:** Sea Green → Marigold → Coral → Cerulean → Raspberry (in that order for multi-series charts).

**Pipeline stage colours:** New (Cerulean), Qualified (Sea Green), Proposal (Marigold), Negotiation (Coral), Won (Sea Green dimmed), Lost (muted grey).

### 6.3 Surfaces & Layout

- **Light mode:** page background `#F0F4F5`; panels and cards white with `border-radius: 12px`, no border, `box-shadow: 0 1px 4px rgba(7,59,76,0.08)`.
- **Dark mode:** page background `#04232E`; panels and cards `#073B4C` (Midnight) with the same radius; shadow adjusted to `0 1px 4px rgba(0,0,0,0.3)`.
- Do not use single-edge borders on panels or top-of-page dividers.
- Do not use gradient fills (except sparingly on the dashboard hero area if needed).
- Sidebar navigation: 240 px wide, with the Accountable wordmark at the top. Active nav item uses a Sea Green left accent bar. A light/dark toggle sits at the very bottom of the sidebar, below the nav links; it shows a sun icon in dark mode and a moon icon in light mode.

### 6.4 Components

| Component | Notes |
|-----------|-------|
| Primary button | Sea Green bg, Midnight text, `border-radius: 8px` |
| Destructive button | Raspberry bg, white text |
| Ghost button | transparent, Midnight border and text |
| Input | white bg, 1 px Midnight-10% border, 8px radius; focus ring Sea Green |
| Modal | white card, `border-radius: 16px`, backdrop `rgba(7,59,76,0.4)` |
| Status badge | Pill shape; Lead = Cerulean, Qualified = Marigold, Customer = Sea Green |
| Stage badge | Pill shape; colour per pipeline stage colour above |

---

## 7. Sample Data

The seed fills:

| Entity | Count | Notes |
|--------|-------|-------|
| Organizations | 10–12 | Spread across 4–5 industries |
| Contacts | 25–30 | Mix of Lead, Qualified, Customer; at least 2–3 per org |
| Deals | 30–35 | All 6 stages represented; 8–10 Won in past 12 months; 3–4 Lost; 4–5 late (open, past close date); close dates spread across next 6 months |
| Contact Activities | 40–50 | Mix of note, call, email; 3–4 with follow-up dates in the past (overdue); 4–5 with follow-up dates within next 14 days |
| Deal Activities | 40–50 | Same mix |
| Stage Changes | Generated automatically | One per deal stage transition implied by the seed data, so timelines look lived-in |

Seed data lives in `backend/seed.py` and runs via `npm run seed` (which calls `uv run python backend/seed.py`).

---

## 8. Testing Strategy

### 8.1 Backend (pytest)

- One test file per router module.
- Each CRUD endpoint: happy path, 404 on missing ID, validation errors.
- Stage change: probability updated correctly, StageChange row inserted, `probability_overridden` behaviour.
- Pipeline position: auto-sort when null, manual position persists, renumber on gap < 1e-9.
- Dashboard endpoint: correct aggregation against fixture data.
- Delete guards: 409 when org has linked records.

### 8.2 Frontend (Vitest)

- Pure utility functions: date helpers, `expectedRevenue` calculation, stage default probability lookup.
- Hooks: mock Axios, verify query key invalidation on mutation.
- Component smoke tests with React Testing Library for the most complex components (DealCard, ActivityTimeline, FollowUpItem).
- Theme persistence: verify that the `useTheme` hook reads the saved value from `localStorage` on mount and writes back when toggled; verify that an absent or invalid stored value defaults to light mode.

### 8.3 End-to-End (Playwright)

Each test starts with a fresh seeded database (`--setup` global fixture calls the seed API).

| Test | Coverage |
|------|----------|
| Dashboard loads with figures | Charts render, follow-up count non-zero |
| Add organization | Appears in list after add; persists after refresh |
| Edit contact | Change applied; persists after refresh |
| Delete organization — blocked | Dialog shows linked records; delete disabled |
| Delete organization — allowed | Confirm dialog; row removed |
| Deal table — late deal highlight | Raspberry indicator visible on late deal row |
| Pipeline drag to new column | Card in new column, stage updated in Deals list |
| Pipeline drag within column | Card order persists after page refresh |
| Log deal activity with follow-up | Appears in deal timeline; appears on dashboard follow-ups |
| Mark follow-up done | Removed from dashboard follow-ups |
| Filter contacts by status | Only matching rows shown |
| Dark mode toggle + reload | Toggle to dark; reload; page loads in dark mode |

---

## 9. Commands

| Command | Action |
|---------|--------|
| `npm run dev` | Starts FastAPI (port 8000) and Vite dev server (port 5173) concurrently |
| `npm test` | Runs pytest, Vitest, and Playwright in sequence; exits non-zero if any fail |
| `npm run seed` | Resets the database to sample data (`uv run python backend/seed.py`) |

The backend and frontend communicate at `http://localhost:8000/api` in development. The Vite dev server proxies `/api` to avoid CORS issues.

---

## 10. Out of Scope

Sign-in, user accounts, multi-user, mobile layout, AI features, email/calendar/phone integrations, non-USD currencies, reports beyond the dashboard, tags, custom fields, editable pipeline stages, import/export. See §Product › Constraints for the full list.
